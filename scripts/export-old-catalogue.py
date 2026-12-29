import json, os, urllib.request

DOMAIN = os.environ["SHOPIFY_STORE_DOMAIN"]
VER = os.environ["SHOPIFY_API_VERSION"]
TOK = os.environ["SHOPIFY_STOREFRONT_TOKEN"]
URL = f"https://{DOMAIN}/api/{VER}/graphql.json"

Q = """
query($c:String){
  products(first:25, after:$c){
    pageInfo{hasNextPage endCursor}
    nodes{
      id handle title productType vendor tags descriptionHtml
      featuredImage{url}
      images(first:15){nodes{url altText}}
      options{name values}
      variants(first:40){nodes{
        id title sku availableForSale
        price{amount currencyCode} compareAtPrice{amount}
        selectedOptions{name value}
      }}
    }
  }
}
"""

def call(cursor):
    body = json.dumps({"query": Q, "variables": {"c": cursor}}).encode()
    req = urllib.request.Request(URL, data=body, headers={
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": TOK,
    })
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode(), strict=False)

all_nodes, cursor = [], None
while True:
    d = call(cursor)
    if "errors" in d:
        print("ERRORS:", json.dumps(d["errors"])[:400]); break
    p = d["data"]["products"]
    all_nodes.extend(p["nodes"])
    if not p["pageInfo"]["hasNextPage"]:
        break
    cursor = p["pageInfo"]["endCursor"]

out = "/private/tmp/claude-501/s/592455875824/scratchpad/old-catalogue.json"
json.dump(all_nodes, open(out, "w"), indent=1)
print("products:", len(all_nodes))
