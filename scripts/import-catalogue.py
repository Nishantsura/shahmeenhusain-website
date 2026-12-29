"""
Import both catalogues into the new Shopify store over the Admin API.

Two sources, kept separate on purpose:

  old    the 61 products exported from the previous store by
         export-old-catalogue.py, with their images pulled straight from
         the old CDN. Shopify copies the bytes into the new store, so
         nothing keeps pointing at the old shop afterwards.

  drive  the 46 style-code folders in the client's "SH - Pictures"
         Drive folder, one product each, named for the folder (SH-033 …).
         Names are deliberately left as the folder code; they get their
         real titles in a later pass.

Neither source is edited here. The Dec 16 doc's changes — the size
matrix, the Red/Maroon renames, the Noor prices — are a separate pass,
so that this one can be re-run and diffed without arguing with them.

Usage:
    export SHOPIFY_ADMIN_TOKEN=shpat_...
    python3 -I scripts/import-catalogue.py --source old   [--dry-run]
    python3 -I scripts/import-catalogue.py --source drive [--dry-run]

Idempotent: a handle that already exists in the store is skipped, so a
failed run can simply be run again.
"""

import argparse, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

STORE = os.environ.get("SHOPIFY_STORE_DOMAIN", "iz3xtm-5x.myshopify.com")
VER = os.environ.get("SHOPIFY_API_VERSION", "2024-10")
ENDPOINT = f"https://{STORE}/admin/api/{VER}/graphql.json"


def mint_token():
    """Shopify closed admin-created custom apps on 1 Jan 2026, so there is
    no `shpat_` token to paste any more. An app built in the Dev Dashboard
    mints its own, and the token only lasts 24 hours — hence minting one
    per run from the client id and secret rather than storing it."""
    cid = os.environ.get("SHOPIFY_CLIENT_ID")
    secret = os.environ.get("SHOPIFY_CLIENT_SECRET")
    if not (cid and secret):
        return None
    body = urllib.parse.urlencode({
        "client_id": cid,
        "client_secret": secret,
        "grant_type": "client_credentials",
    }).encode()
    req = urllib.request.Request(
        f"https://{STORE}/admin/oauth/access_token", data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"})
    with urllib.request.urlopen(req, timeout=60) as r:
        d = json.loads(r.read().decode())
    print(f"minted a token, valid {d.get('expires_in', '?')}s")
    return d["access_token"]


# A pasted token still works for a legacy app made before 2026.
TOKEN = os.environ.get("SHOPIFY_ADMIN_TOKEN")

SCRATCH = "/private/tmp/claude-501/s/592455875824/scratchpad"
OLD_JSON = f"{SCRATCH}/old-catalogue.json"
DRIVE_FILES = f"{SCRATCH}/drive-files.json"

# Drive serves any link-shared file at this host. w2048 is a good web
# master: ~0.5 MB rather than the 8 MB original, and still large enough
# for Shopify's zoom.
DRIVE_IMG = "https://lh3.googleusercontent.com/d/{id}=w2048"


# --------------------------------------------------------------- transport

def gql(query, variables=None, tries=5):
    body = json.dumps({"query": query, "variables": variables or {}}).encode()
    req = urllib.request.Request(ENDPOINT, data=body, headers={
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": TOKEN,
    })
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                d = json.loads(r.read().decode(), strict=False)
        except urllib.error.HTTPError as e:
            if e.code in (429, 502, 503) and attempt < tries - 1:
                time.sleep(2 * (attempt + 1)); continue
            raise
        if d.get("errors"):
            msg = json.dumps(d["errors"])
            throttled = "THROTTLED" in msg.upper()
            if throttled and attempt < tries - 1:
                time.sleep(2 * (attempt + 1)); continue
            raise SystemExit("GraphQL errors: " + msg[:600])
        return d["data"]
    raise SystemExit("exhausted retries")


def user_errors(payload, *keys):
    for k in keys:
        blk = payload.get(k) or {}
        errs = blk.get("userErrors") or []
        if errs:
            return json.dumps(errs)[:400]
    return None


# --------------------------------------------------------------- store read

Q_EXISTING = """
query($c:String){ products(first:250, after:$c){
  pageInfo{hasNextPage endCursor} nodes{ id handle } } }
"""

def existing_handles():
    out, cursor = {}, None
    while True:
        d = gql(Q_EXISTING, {"c": cursor})["products"]
        for n in d["nodes"]:
            out[n["handle"]] = n["id"]
        if not d["pageInfo"]["hasNextPage"]:
            return out
        cursor = d["pageInfo"]["endCursor"]


# --------------------------------------------------------------- mutations

M_CREATE = """
mutation($input: ProductInput!){
  productCreate(input:$input){
    product{ id handle title }
    userErrors{ field message }
  } }
"""

M_VARIANTS = """
mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!){
  productVariantsBulkCreate(
      productId:$productId, variants:$variants,
      strategy: REMOVE_STANDALONE_VARIANT){
    productVariants{ id title }
    userErrors{ field message }
  } }
"""

M_MEDIA = """
mutation($productId: ID!, $media: [CreateMediaInput!]!){
  productCreateMedia(productId:$productId, media:$media){
    media{ status }
    mediaUserErrors{ field message }
  } }
"""


def create_product(spec, dry):
    """spec: dict with title, handle, status, and optional descriptionHtml,
    productType, vendor, tags, options, variants, media."""
    if dry:
        print(f"  DRY  {spec['handle']:<52} "
              f"{len(spec.get('variants', [])):>2}v {len(spec.get('media', [])):>2}img")
        return None

    pinput = {
        "title": spec["title"],
        "handle": spec["handle"],
        "status": spec["status"],
    }
    for k in ("descriptionHtml", "productType", "vendor", "tags"):
        if spec.get(k):
            pinput[k] = spec[k]
    if spec.get("options"):
        pinput["productOptions"] = spec["options"]

    d = gql(M_CREATE, {"input": pinput})
    err = user_errors(d, "productCreate")
    if err:
        print(f"  FAIL {spec['handle']}: {err}"); return None
    pid = d["productCreate"]["product"]["id"]

    if spec.get("variants"):
        d = gql(M_VARIANTS, {"productId": pid, "variants": spec["variants"]})
        err = user_errors(d, "productVariantsBulkCreate")
        if err:
            print(f"  warn {spec['handle']} variants: {err}")

    if spec.get("media"):
        # Shopify fetches each URL itself; batch to keep the call small.
        for i in range(0, len(spec["media"]), 10):
            d = gql(M_MEDIA, {"productId": pid, "media": spec["media"][i:i + 10]})
            err = user_errors(d, "productCreateMedia")
            if err:
                print(f"  warn {spec['handle']} media: {err}")

    print(f"  ok   {spec['handle']:<52} "
          f"{len(spec.get('variants', [])):>2}v {len(spec.get('media', [])):>2}img")
    return pid


# --------------------------------------------------------------- source: old

SIZE_ORDER = ["3XS", "2XS", "XS", "S", "M", "L", "XL", "XXL", "2XL",
              "3XL", "4XL", "5XL", "6XL"]


def build_old():
    products = json.load(open(OLD_JSON))
    specs = []
    for p in products:
        variants = []
        for v in p["variants"]["nodes"]:
            size = v["title"]
            vin = {
                "optionValues": [{"optionName": "Size", "name": size}],
                "price": v["price"]["amount"],
            }
            if v.get("compareAtPrice"):
                vin["compareAtPrice"] = v["compareAtPrice"]["amount"]
            if (v.get("sku") or "").strip():
                vin["inventoryItem"] = {"sku": v["sku"].strip(), "tracked": False}
            else:
                vin["inventoryItem"] = {"tracked": False}
            # Everything is made to order, so stock is untracked and the
            # piece is always buyable. The exception is a variant the old
            # store had already sold out: track it at zero so it stays
            # sold out rather than quietly coming back on sale.
            if not v["availableForSale"]:
                vin["inventoryItem"] = {"tracked": True}
                vin["inventoryPolicy"] = "DENY"
            variants.append(vin)

        order = {s: i for i, s in enumerate(SIZE_ORDER)}
        variants.sort(key=lambda x: order.get(
            x["optionValues"][0]["name"], 99))
        values = [{"name": v["optionValues"][0]["name"]} for v in variants]

        media = []
        for img in p["images"]["nodes"]:
            media.append({
                "originalSource": img["url"],
                "alt": img.get("altText") or p["title"],
                "mediaContentType": "IMAGE",
            })

        specs.append({
            "title": p["title"],
            "handle": p["handle"],
            "status": "ACTIVE",
            "descriptionHtml": p.get("descriptionHtml") or "",
            "productType": p.get("productType") or "",
            "vendor": p.get("vendor") or "Shahmeen Husain",
            "tags": p.get("tags") or [],
            "options": [{"name": "Size", "values": values}],
            "variants": variants,
            "media": media,
        })
    return specs


# ------------------------------------------------------------- source: drive

def build_drive():
    folders = json.load(open(DRIVE_FILES))
    specs = []
    for code in sorted(folders):
        files = folders[code]
        if not isinstance(files, list) or not files:
            continue
        imgs = [f for f in files
                if re.search(r"\.(jpe?g|png|webp)$", f["name"], re.I)]
        imgs.sort(key=lambda f: f["name"])
        media = [{
            "originalSource": DRIVE_IMG.format(id=f["id"]),
            "alt": code,
            "mediaContentType": "IMAGE",
        } for f in imgs]

        specs.append({
            # Folder code verbatim, as asked — real titles come later.
            "title": code,
            # Prefixed, because four codes (SH-035, SH-041, SH-042,
            # SH-043) are already handles of real products in the old
            # store. Without the prefix those four would be skipped as
            # "already exists" and their photos would never arrive.
            "handle": f"drive-{code.lower()}",
            # Draft, so 46 placeholder-named products cannot reach the
            # storefront or collide with the real catalogue. Visible in
            # admin, and one bulk edit flips them.
            "status": "DRAFT",
            "vendor": "Shahmeen Husain",
            "tags": ["drive-import", code],
            "media": media,
        })
    return specs


# --------------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", choices=["old", "drive"], required=True)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()

    global TOKEN
    if not a.dry_run and not TOKEN:
        TOKEN = mint_token()
    if not a.dry_run and not TOKEN:
        sys.exit("Set SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET "
                 "(or SHOPIFY_ADMIN_TOKEN for a pre-2026 app).")

    specs = build_old() if a.source == "old" else build_drive()
    if a.limit:
        specs = specs[:a.limit]

    print(f"source={a.source} store={STORE} products={len(specs)} "
          f"images={sum(len(s.get('media', [])) for s in specs)} "
          f"variants={sum(len(s.get('variants', [])) for s in specs)}")

    have = {} if a.dry_run else existing_handles()
    if have:
        print(f"already in store: {len(have)} products")

    made = skipped = 0
    for s in specs:
        if s["handle"] in have:
            skipped += 1
            print(f"  skip {s['handle']} (exists)")
            continue
        if create_product(s, a.dry_run):
            made += 1
    print(f"\ncreated={made} skipped={skipped} total={len(specs)}")


if __name__ == "__main__":
    main()
