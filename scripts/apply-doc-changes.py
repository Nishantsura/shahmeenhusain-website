"""
Apply the client's 16 Dec 2026 document to the new Shopify store.

The import (import-catalogue.py) deliberately copied both sources
verbatim, so the store currently mirrors the old catalogue rather than
the corrected one. This pass is the correction, kept separate so it can
be read, re-run and argued with on its own.

What it changes, all of it straight from the doc:

  renames     two products the doc says are maroon, not red, plus a
              double space in a third title. The handles are left alone:
              the old site is live on those URLs, and a handle change
              without a redirect would break inbound links. Flagged
              rather than fixed, because the redirect is a decision.
  prices      three Noor outfits, from the Noor price sheet.
  sizes       the doc's per-product table. Every outfit ends on
              XS, S, M, L, XL, XXL, 3XL; anything else is made to
              measure, which this storefront already handles through
              cart line attributes, not a variant.
  new         the two Noor outfits that were never on the old store.
              Their photographs come from the Drive folders the doc
              names for them.

Not in scope, on purpose: the doc's full replacement copy for all 63
outfits. That is a rewrite to be read before it lands, not a migration.

Usage:
    set -a && . ./.env.local && set +a
    python3 -I scripts/apply-doc-changes.py [--dry-run]

Idempotent: every step checks the live state first, so a partial run can
simply be run again.
"""

import argparse, json, os, sys, time, urllib.error, urllib.parse, urllib.request

STORE = os.environ.get("SHOPIFY_STORE_DOMAIN", "iz3xtm-5x.myshopify.com")
VER = os.environ.get("SHOPIFY_API_VERSION", "2024-10")
ENDPOINT = f"https://{STORE}/admin/api/{VER}/graphql.json"
SCRATCH = "/private/tmp/claude-501/s/592455875824/scratchpad"
DRIVE_IMG = "https://lh3.googleusercontent.com/d/{id}=w2048"

# The house size run. Order matters: Shopify shows option values in the
# order they are stored, and a picker that reads XS, S, M, 3XL, XXL
# looks broken even when every size is present.
SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"]

# --- the doc, transcribed -------------------------------------------------
# "Products to update in Shopify", by the names the doc uses. Where the
# doc names a product the rename below also touches, it uses the NEW
# name, so renames are applied first.

ADD_XS = """Rust Orange Chikankari Palazzo Set; Pink & Yellow Embellished Printed Lehenga Set;
Powder Blue Embellished Printed Lehenga Set; Rust Orange Chikankari Lehenga Set;
Sky Blue Tissue Anarkali Set; Lilac Tissue Lehenga Set; Violet Chikankari Pleated Lehenga Set;
Fuchsia Chikankari Anarkali Set; Emerald Green Chikankari Anarkali Dress;
Royal Blue Chikankari Anarkali Dress; Fuchsia Chikankari Lehenga Set;
Emerald Green Chikankari Anarkali Set; Emerald Green Pleated Lehenga Set;
Royal Blue Chikankari Lehenga Set; Pastel Pink Organza & Crepe Embellished Gown;
Emerald Green Chikankari Embroidered Lehenga Set; Grey Printed Dress with Embellishments;
Pink Paisley Print Lehenga Set; Maroon Chikankari Crop Top & Skirt"""

ADD_XXL_3XL = """Noor Soft White Gown; Noor Soft White Lehenga Set; Noor Soft White Sharara Set"""
ADD_3XL = """Maroon Chikankari Anarkali Set; Black Pleated Dress"""
DROP_TINY = """Noor Soft White Lehenga Set; Noor Soft White Sharara Set"""
DROP_HUGE = """Powder Blue Embellished Printed Lehenga Set; Sky Blue Tissue Anarkali Set;
Emerald Green Pleated Lehenga Set; Grey Printed Dress with Embellishments;
Pink Paisley Print Lehenga Set"""
RENAME_2XL = """Kavya Lehenga Set; Anvi Lehenga Set; Anvi Blouse & Skirt; Kavya Blouse & Skirt;
Olive Green Chikankari Palazzo set; Bronze & Bottle Green Zari Lehenga Set"""


def names(block):
    return [n.strip() for n in block.replace("\n", " ").split(";") if n.strip()]


# Title fixes. The first two are the doc's "photos and descriptions are
# maroon, not red". The third is a double space in the store's own title
# that the doc's copy silently corrects.
RENAMES = {
    "Red Chikankari Pleated Dress Set": "Maroon Chikankari Pleated Dress Set",
    "Red Chikankari Crop Top & Skirt": "Maroon Chikankari Crop Top & Skirt",
    "Violet Chikankari  Pleated Lehenga Set": "Violet Chikankari Pleated Lehenga Set",
}

# From the Noor price sheet, via the doc. All three were imported at the
# old store's 30,087.
REPRICE = {
    "Noor Soft White Gown": "34900",
    "Noor Soft White Sharara Set": "29900",
    "Noor Soft White Lehenga Set": "29900",
}

# The two outfits the old store never carried. Drive folder codes are the
# doc's; SH-093 and SH-094 are the same outfit shot twice, so both sets
# of photographs go on the one product.
NEW_PRODUCTS = [
    {
        "title": "Noor Soft White Short-Sleeved Lehenga Set",
        "handle": "noor-soft-white-short-sleeved-lehenga-set",
        "price": "29900",
        "productType": "Lehenga",
        "folders": ["SH-093", "SH-094"],
        "blurb": "A soft white georgette blouse and lehenga, embroidered with "
                 "glass beads and thread, and paired with a dupatta.",
        "colour": "Soft White",
        "fabric": "Georgette",
        "embroidery": "Glass Beads and Thread",
        "components": "Blouse, Lehenga and Dupatta",
    },
    {
        "title": "Noor Top & Palazzo Set",
        "handle": "noor-top-palazzo-set",
        "price": "24900",
        "productType": "Co-ords",
        "folders": ["SH-095"],
        "blurb": "A soft white georgette peplum top and palazzo, embroidered "
                 "with glass beads and thread.",
        "colour": "Soft White",
        "fabric": "Georgette",
        "embroidery": "Glass Beads and Thread",
        "components": "Peplum Top and Palazzo",
    },
]


def body_html(p):
    # The house pattern, as the other 61 products already use it. The
    # doc's own copy says "Includes"; the store says "Components". Left
    # as the store has it so these two read like their siblings, and
    # normalised across all 63 when the copy rewrite lands.
    return (
        f"<p><strong><span>{p['title']}</span></strong></p>"
        f"<p><span>{p['blurb']}</span></p>"
        f"<p><strong><span>Colour:</span></strong><span> {p['colour']}</span><br>"
        f"<strong><span>Fabric:</span></strong><span> {p['fabric']}</span><br>"
        f"<strong><span>Embroidery:</span></strong><span> {p['embroidery']}</span><br>"
        f"<strong><span>Components:</span></strong><span> {p['components']}</span></p>"
    )


# --------------------------------------------------------------- transport

def mint_token():
    cid, secret = os.environ.get("SHOPIFY_CLIENT_ID"), os.environ.get("SHOPIFY_CLIENT_SECRET")
    if not (cid and secret):
        return None
    body = urllib.parse.urlencode({
        "client_id": cid, "client_secret": secret,
        "grant_type": "client_credentials"}).encode()
    req = urllib.request.Request(
        f"https://{STORE}/admin/oauth/access_token", data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())["access_token"]


TOKEN = os.environ.get("SHOPIFY_ADMIN_TOKEN")


def gql(query, variables=None, tries=5):
    body = json.dumps({"query": query, "variables": variables or {}}).encode()
    req = urllib.request.Request(ENDPOINT, data=body, headers={
        "Content-Type": "application/json", "X-Shopify-Access-Token": TOKEN})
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
            if "THROTTLED" in msg.upper() and attempt < tries - 1:
                time.sleep(2 * (attempt + 1)); continue
            raise SystemExit("GraphQL errors: " + msg[:600])
        return d["data"]
    raise SystemExit("exhausted retries")


def errs(payload, *keys):
    for k in keys:
        for e in (payload.get(k) or {}).get("userErrors") or []:
            return json.dumps(payload[k]["userErrors"])[:300]
    return None


# --------------------------------------------------------------- store read

Q_ALL = """
query($c:String){ products(first:100, after:$c){
  pageInfo{hasNextPage endCursor}
  nodes{ id title handle tags
    options{ id name optionValues{ id name } }
    variants(first:40){ nodes{ id title price
      selectedOptions{ name value } } } } } }
"""


def load_store():
    out, c = [], None
    while True:
        p = gql(Q_ALL, {"c": c})["products"]
        out += p["nodes"]
        if not p["pageInfo"]["hasNextPage"]:
            return out
        c = p["pageInfo"]["endCursor"]


# --------------------------------------------------------------- mutations

M_PROD_UPDATE = """
mutation($input:ProductInput!){ productUpdate(input:$input){
  product{id title} userErrors{field message} } }"""

M_VAR_UPDATE = """
mutation($pid:ID!,$vars:[ProductVariantsBulkInput!]!){
  productVariantsBulkUpdate(productId:$pid, variants:$vars){
    productVariants{id title} userErrors{field message} } }"""

M_VAR_CREATE = """
mutation($pid:ID!,$vars:[ProductVariantsBulkInput!]!){
  productVariantsBulkCreate(productId:$pid, variants:$vars){
    productVariants{id title} userErrors{field message} } }"""

M_VAR_DELETE = """
mutation($pid:ID!,$ids:[ID!]!){
  productVariantsBulkDelete(productId:$pid, variantsIds:$ids){
    product{id} userErrors{field message} } }"""

M_REORDER = """
mutation($pid:ID!,$opts:[OptionReorderInput!]!){
  productOptionsReorder(productId:$pid, options:$opts){
    product{id} userErrors{field message} } }"""

M_CREATE = """
mutation($input:ProductInput!){ productCreate(input:$input){
  product{id handle options{id name}} userErrors{field message} } }"""

M_MEDIA = """
mutation($pid:ID!,$media:[CreateMediaInput!]!){
  productCreateMedia(productId:$pid, media:$media){
    mediaUserErrors{field message} } }"""


def size_of(v):
    for o in v["selectedOptions"]:
        if o["name"].lower() == "size":
            return o["value"]
    return v["title"]


def main():
    global TOKEN
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    if not TOKEN:
        TOKEN = mint_token()
    if not TOKEN:
        sys.exit("no token: set SHOPIFY_CLIENT_ID/SECRET or SHOPIFY_ADMIN_TOKEN")

    prods = load_store()
    by_title = {p["title"]: p for p in prods}
    dry = a.dry_run
    tag = "would " if dry else ""
    done = {"rename": 0, "price": 0, "size": 0, "new": 0}

    # 1. renames, first, because the size table uses the new names.
    for old, new in RENAMES.items():
        p = by_title.get(old)
        if not p:
            if new not in by_title:
                print(f"  !! rename: neither {old!r} nor {new!r} in store")
            continue
        print(f"  {tag}rename  {old}  ->  {new}")
        if not dry:
            d = gql(M_PROD_UPDATE, {"input": {"id": p["id"], "title": new}})
            if (e := errs(d, "productUpdate")):
                sys.exit("rename failed: " + e)
        p["title"] = new
        by_title[new] = by_title.pop(old)
        done["rename"] += 1

    # 2. prices.
    for title, price in REPRICE.items():
        p = by_title.get(title)
        if not p:
            print(f"  !! reprice: {title!r} not in store"); continue
        cur = {v["price"] for v in p["variants"]["nodes"]}
        if cur == {f"{float(price):.2f}"}:
            continue
        print(f"  {tag}reprice {title}  {sorted(cur)[0]} -> {price}")
        if not dry:
            d = gql(M_VAR_UPDATE, {"pid": p["id"], "vars": [
                {"id": v["id"], "price": price} for v in p["variants"]["nodes"]]})
            if (e := errs(d, "productVariantsBulkUpdate")):
                sys.exit("reprice failed: " + e)
        done["price"] += 1

    # 3. sizes. Build the target run per product, then reconcile.
    want = {}
    for t in names(ADD_XS):
        want.setdefault(t, set()).add("XS")
    for t in names(ADD_XXL_3XL):
        want.setdefault(t, set()).update({"XXL", "3XL"})
    for t in names(ADD_3XL):
        want.setdefault(t, set()).add("3XL")
    drop = {}
    for t in names(DROP_TINY):
        drop.setdefault(t, set()).update({"3XS", "2XS"})
    for t in names(DROP_HUGE):
        drop.setdefault(t, set()).update({"4XL", "5XL", "6XL"})
    rename2xl = set(names(RENAME_2XL))

    for title in sorted(set(want) | set(drop) | rename2xl):
        p = by_title.get(title)
        if not p:
            print(f"  !! sizes: {title!r} not in store"); continue
        vs = p["variants"]["nodes"]
        have = {size_of(v): v for v in vs}
        acts = []

        if title in rename2xl and "2XL" in have:
            acts.append("2XL->XXL")
            if not dry:
                d = gql(M_VAR_UPDATE, {"pid": p["id"], "vars": [{
                    "id": have["2XL"]["id"],
                    "optionValues": [{"optionName": "Size", "name": "XXL"}]}]})
                if (e := errs(d, "productVariantsBulkUpdate")):
                    sys.exit(f"{title}: 2XL rename failed: " + e)
            have["XXL"] = have.pop("2XL")

        gone = sorted(drop.get(title, set()) & set(have))
        if gone:
            acts.append("-" + ",".join(gone))
            if not dry:
                d = gql(M_VAR_DELETE, {"pid": p["id"],
                                       "ids": [have[s]["id"] for s in gone]})
                if (e := errs(d, "productVariantsBulkDelete")):
                    sys.exit(f"{title}: delete failed: " + e)
            for s in gone:
                have.pop(s)

        add = [s for s in SIZES if s in want.get(title, set()) and s not in have]
        if add:
            acts.append("+" + ",".join(add))
            price = REPRICE.get(title) or vs[0]["price"]
            if not dry:
                d = gql(M_VAR_CREATE, {"pid": p["id"], "vars": [{
                    "price": price,
                    "optionValues": [{"optionName": "Size", "name": s}],
                    "inventoryItem": {"tracked": False},
                } for s in add]})
                if (e := errs(d, "productVariantsBulkCreate")):
                    sys.exit(f"{title}: create failed: " + e)
            for s in add:
                have[s] = {"id": None}

        # Put the run back in house order. A new variant lands at the
        # end, so XS added to S,M,L reads S,M,L,XS without this.
        order = [s for s in SIZES if s in have]
        opt = next((o for o in p["options"] if o["name"].lower() == "size"), None)
        if opt and not dry and (add or gone or "2XL->XXL" in acts):
            live = next(o for o in gql(
                "query($id:ID!){product(id:$id){options{id name optionValues{id name}}}}",
                {"id": p["id"]})["product"]["options"] if o["name"].lower() == "size")
            idx = {v["name"]: v["id"] for v in live["optionValues"]}
            if [v["name"] for v in live["optionValues"]] != order:
                acts.append("reorder")
                d = gql(M_REORDER, {"pid": p["id"], "opts": [{
                    "id": live["id"],
                    "values": [{"id": idx[s]} for s in order if s in idx]}]})
                if (e := errs(d, "productOptionsReorder")):
                    sys.exit(f"{title}: reorder failed: " + e)

        if acts:
            print(f"  {tag}sizes   {title:<48} {' '.join(acts)}  -> {','.join(order)}")
            done["size"] += 1

    # 4. the two new outfits. Declaring the seven option values on
    # productCreate makes Shopify build the seven variants itself, so
    # this finds them and sets the price rather than creating them
    # again — which is also what lets a half-finished run be re-run.
    folders = json.load(open(f"{SCRATCH}/drive-files.json"))
    Q_ONE = """query($h:String!){ productByHandle(handle:$h){
      id variants(first:40){nodes{id title price}}
      media(first:50){nodes{id}} } }"""

    for spec in NEW_PRODUCTS:
        imgs = [f for code in spec["folders"] for f in folders.get(code, [])]
        live = gql(Q_ONE, {"h": spec["handle"]})["productByHandle"]

        if live is None:
            print(f"  {tag}create  {spec['title']:<48} "
                  f"{len(SIZES)}v  {len(imgs)}img  Rs {spec['price']}")
            if dry:
                done["new"] += 1
                continue
            d = gql(M_CREATE, {"input": {
                "title": spec["title"], "handle": spec["handle"],
                "descriptionHtml": body_html(spec), "vendor": "shahmeenhusain",
                "productType": spec["productType"], "status": "ACTIVE",
                "tags": ["Noor", "New Arrival", spec["productType"]],
                "productOptions": [{"name": "Size",
                                    "values": [{"name": s} for s in SIZES]}],
            }})
            if (e := errs(d, "productCreate")):
                sys.exit("create failed: " + e)
            live = gql(Q_ONE, {"h": spec["handle"]})["productByHandle"]
        else:
            print(f"  -- {spec['title']}: already there, checking price and photos")
            if dry:
                continue

        vs = live["variants"]["nodes"]
        missing = [x for x in SIZES if x not in {v["title"] for v in vs}]
        if missing:
            d = gql(M_VAR_CREATE, {"pid": live["id"], "vars": [{
                "price": spec["price"],
                "optionValues": [{"optionName": "Size", "name": x}],
                "inventoryItem": {"tracked": False},
            } for x in missing]})
            if (e := errs(d, "productVariantsBulkCreate")):
                sys.exit("adding sizes to the new product failed: " + e)
            print(f"     added {','.join(missing)}")
            vs = gql(Q_ONE, {"h": spec["handle"]})["productByHandle"]["variants"]["nodes"]

        if {v["price"] for v in vs} != {f"{float(spec['price']):.2f}"}:
            d = gql(M_VAR_UPDATE, {"pid": live["id"], "vars": [{
                "id": v["id"], "price": spec["price"],
                "inventoryItem": {"tracked": False},
            } for v in vs]})
            if (e := errs(d, "productVariantsBulkUpdate")):
                sys.exit("pricing the new product failed: " + e)
            print(f"     priced {len(vs)} sizes at Rs {spec['price']}")

        if imgs and not live["media"]["nodes"]:
            d = gql(M_MEDIA, {"pid": live["id"], "media": [{
                "mediaContentType": "IMAGE",
                "originalSource": DRIVE_IMG.format(id=f["id"]),
                "alt": spec["title"],
            } for f in imgs]})
            if (e := errs(d, "productCreateMedia")):
                print("     media warning: " + e)
            else:
                print(f"     sent {len(imgs)} photographs")
        done["new"] += 1

    # 5. A size added to a piece whose every other size is sold out
    # must not be the one size a customer can buy. The old store marked
    # those pieces unavailable, and nothing in the doc says to put them
    # back on sale, so the new size inherits the state of its siblings
    # and the house decides later whether the whole piece returns.
    for p in load_store():
        if "drive-import" in p["tags"]:
            continue
        vs = p["variants"]["nodes"]
        ids = [v["id"] for v in vs]
        d = gql("""query($id:ID!){product(id:$id){variants(first:40){nodes{
                 id title availableForSale}}}}""", {"id": p["id"]})
        vs = d["product"]["variants"]["nodes"]
        open_ = [v for v in vs if v["availableForSale"]]
        shut = [v for v in vs if not v["availableForSale"]]
        # Only the case this pass created: a lone new size left open on
        # an otherwise closed piece.
        if len(open_) == 1 and len(shut) >= 5:
            print(f"  {tag}close   {p['title']:<48} "
                  f"{open_[0]['title']} (every other size is sold out)")
            if not dry:
                d = gql(M_VAR_UPDATE, {"pid": p["id"], "vars": [{
                    "id": open_[0]["id"],
                    "inventoryItem": {"tracked": True},
                    "inventoryPolicy": "DENY",
                }]})
                if (e := errs(d, "productVariantsBulkUpdate")):
                    sys.exit("closing the new size failed: " + e)
            done["size"] += 1

    print(f"\n{'would apply' if dry else 'applied'}: "
          f"{done['rename']} renames, {done['price']} repricings, "
          f"{done['size']} size changes, {done['new']} new products")


if __name__ == "__main__":
    main()
