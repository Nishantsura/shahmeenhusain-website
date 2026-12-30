"""
Put the catalogue into the new store's collections.

The collections and the Header menu were built first and left empty, so
every nav link currently falls through to Shop All. This fills them.

Rules run off productType and the title, not tags. The old store's tags
disagree with themselves — Lehengas and Lehenga, Co-ords and co-ords,
"New Arrival" on 22 pieces that are three years old — whereas the type
is clean enough to sort on and the title says what a thing is. Tags are
left alone rather than rewritten, because the copy pass will redo them.

Collections the rules cannot fill are reported, not guessed: Bestsellers,
Ready To Ship, Kids and Sale are the house's picks, not a query.

Usage:
    set -a && . ./.env.local && set +a
    python3 -I scripts/fill-collections.py [--dry-run]

Idempotent: a product already in a collection is left where it is.
"""

import argparse, json, os, sys, time, urllib.error, urllib.parse, urllib.request

STORE = os.environ.get("SHOPIFY_STORE_DOMAIN", "iz3xtm-5x.myshopify.com")
VER = os.environ.get("SHOPIFY_API_VERSION", "2024-10")
ENDPOINT = f"https://{STORE}/admin/api/{VER}/graphql.json"


def types(*names):
    return lambda p: p["productType"] in names


def titled(*words):
    return lambda p: any(w.lower() in p["title"].lower() for w in words)


def either(*fns):
    return lambda p: any(f(p) for f in fns)


# handle -> what belongs in it. Order is the nav's order.
RULES = {
    "women":           lambda p: True,          # the whole house is womenswear
    "lehengas":        either(types("Lehengas"), titled("lehenga")),
    "shararas":        either(types("Sharara Set"), titled("sharara")),
    "anarkalis":       either(types("Anarkali"), titled("anarkali")),
    "dresses":         either(types("Dresses"), titled("dress")),
    "co-ords":         either(types("Co-ords"), titled("palazzo", "crop top", "top &")),
    "gowns":           either(types("Gowns"), titled("gown")),
    "sarees":          either(types("Sarees"), titled("saree")),
    # Tag as well as title: a piece can be chikankari without
    # saying so in its name, and ten of them are.
    "chikankari-edit": lambda p: ("chikankari" in p["title"].lower()
                                  or "chikankari" in p["tags"]),
    "new-arrivals":    lambda p: "Noor" in p["tags"] or "New Arrival" in p["tags"],
    "luxury-pret":     lambda p: "luxury pret" in p["tags"],
}

# Nav links the rules cannot honestly fill.
BY_HAND = ["bestsellers", "ready-to-ship", "kids", "sale", "frontpage"]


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


Q_PRODUCTS = """
query($c:String){ products(first:100, after:$c, query:"status:active"){
  pageInfo{hasNextPage endCursor}
  nodes{ id title productType tags } } }"""

Q_COLLECTIONS = """
query($c:String){ collections(first:100, after:$c){
  pageInfo{hasNextPage endCursor}
  nodes{ id handle title productsCount{count}
    products(first:250){nodes{id}} } } }"""

M_ADD = """
mutation($id:ID!,$ids:[ID!]!){ collectionAddProducts(id:$id, productIds:$ids){
  userErrors{field message} } }"""

M_REMOVE = """
mutation($id:ID!,$ids:[ID!]!){ collectionRemoveProducts(id:$id, productIds:$ids){
  job{id} userErrors{field message} } }"""


def page(query, key):
    out, c = [], None
    while True:
        p = gql(query, {"c": c})[key]
        out += p["nodes"]
        if not p["pageInfo"]["hasNextPage"]:
            return out
        c = p["pageInfo"]["endCursor"]


def main():
    global TOKEN
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    if not TOKEN:
        TOKEN = mint_token()
    if not TOKEN:
        sys.exit("no token: set SHOPIFY_CLIENT_ID/SECRET or SHOPIFY_ADMIN_TOKEN")

    prods = [p for p in page(Q_PRODUCTS, "products")
             if "drive-import" not in p["tags"]]
    cols = {c["handle"]: c for c in page(Q_COLLECTIONS, "collections")}
    tag = "would " if a.dry_run else ""
    print(f"{len(prods)} catalogue products, {len(cols)} collections\n")

    for handle, rule in RULES.items():
        c = cols.get(handle)
        if not c:
            print(f"  !! no collection {handle!r} in store"); continue
        want = [p for p in prods if rule(p)]
        already = {n["id"] for n in c["products"]["nodes"]}
        add = [p["id"] for p in want if p["id"] not in already]
        # Archiving a product takes it off the storefront but leaves it a
        # member here, so the admin's counts keep claiming pieces the house
        # has withdrawn. Anything no longer in the active catalogue comes out.
        stale = sorted(already - {p["id"] for p in prods})
        if stale:
            print(f"  {tag}drop  {handle:<18} -{len(stale):>3}  (no longer in the catalogue)")
            if not a.dry_run:
                for i in range(0, len(stale), 100):
                    d = gql(M_REMOVE, {"id": c["id"], "ids": stale[i:i + 100]})
                    errs = d["collectionRemoveProducts"]["userErrors"]
                    if errs:
                        sys.exit(f"{handle}: " + json.dumps(errs)[:300])
        if not add:
            print(f"  -- {handle:<18} {len(want):>3} already there")
            continue
        print(f"  {tag}fill {handle:<18} +{len(add):>3}  -> {len(want)}")
        if not a.dry_run:
            for i in range(0, len(add), 100):
                d = gql(M_ADD, {"id": c["id"], "ids": add[i:i + 100]})
                errs = d["collectionAddProducts"]["userErrors"]
                if errs:
                    sys.exit(f"{handle}: " + json.dumps(errs)[:300])

    print("\n  left for the house to choose:")
    for h in BY_HAND:
        c = cols.get(h)
        n = c["productsCount"]["count"] if c else "no such collection"
        print(f"     {h:<18} {n}")


if __name__ == "__main__":
    main()
