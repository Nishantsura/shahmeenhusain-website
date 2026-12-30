import csv, json, os, re, sys
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "scripts", "data")
WORK = os.environ.get("CATALOGUE_WORK", "/tmp/shahmeen-catalogue")
os.makedirs(WORK, exist_ok=True)


# code -> outfit title, transcribed from the client's Dec 16 doc,
# "Photo folders / Outfits with a Drive folder".
DOC_MAP = {
 "SH-033":"Maroon Chikankari Pleated Lehenga Set","SH-034":"Lemon Green Palazzo Set",
 "SH-035":"Maroon Chikankari Anarkali Dress","SH-037":"Bronze & Bottle Green Zari Lehenga Set",
 "SH-038":"Maroon Chikankari Pleated Dress Set","SH-039":"Maroon Chikankari Crop Top & Skirt",
 "SH-041":"Violet Sharara Set","SH-042":"Maroon Chikankari Lehenga Set",
 "SH-043":"Orange Embellished Lehenga Set","SH-050":"Pink Chikankari Pleated Lehenga Set",
 "SH-052":"Purple Raw Silk and Organza Lehenga Set","SH-053":"Mosaic Printed Lehenga",
 "SH-054":"Crimson Printed Lehenga","SH-055":"Floral Print Lehenga",
 "SH-056":"Aqua Mirror Sharara Set","SH-057":"Grey Printed Dress with Embellishments",
 "SH-058":"Emerald Green Chikankari Embroidered Lehenga Set",
 "SH-060":"Pastel Pink Organza & Crepe Embellished Gown","SH-061":"Pink Paisley Print Lehenga Set",
 "SH-065":"Royal Blue Chikankari Lehenga Set","SH-066":"Emerald Green Pleated Lehenga Set",
 "SH-067":"Emerald Green Chikankari Anarkali Set","SH-068":"Royal Blue Chikankari Anarkali Dress",
 "SH-069":"Emerald Green Chikankari Anarkali Dress","SH-071":"Fuchsia Chikankari Lehenga Set",
 "SH-073":"Rust Orange Chikankari Lehenga Set","SH-074":"Rust Orange Chikankari Palazzo Set",
 "SH-075":"Pink & Yellow Embellished Printed Lehenga Set",
 "SH-076":"Powder Blue Embellished Printed Lehenga Set",
 "SH-091":"Noor Soft White Gown","SH-092":"Noor Soft White Sharara Set",
 "SH-093":"Noor Soft White Short-Sleeved Lehenga Set","SH-095":"Noor Top & Palazzo Set",
 "SH-096":"Anvi Lehenga Set","SH-097":"Kavya Lehenga Set",
 "SH-098":"Anvi Blouse & Skirt","SH-099":"Kavya Blouse & Skirt",
 # Not in the doc's table: the doc called SH-094 a reshoot of SH-093 and said
 # to skip it. The Dec 30 sheet gives it its own row, its own price and the
 # name the store already carries for a separate Noor lehenga set, so it is
 # treated as that product. Flagged for the client.
 "SH-094":"Noor Soft White Lehenga Set",
}
# "Folders to skip — do not add these to the website", from the same doc.
SKIP = {"SH-032":"client: not being listed","SH-040":"client: not being listed",
        "SH-051":"client: not being listed","SH-059":"client: not being listed",
        "SH-062":"client: not being listed","SH-063":"client: not being listed",
        "SH-064":"client: not being listed","SH-100":"client: same outfit as SH-093"}

def sheet_rows():
    out = {}
    for tab in ("noor", "anvi-kavya"):
        rows = list(csv.reader(open(os.path.join(DATA, f"sheet-{tab}.csv"), encoding="utf8")))
        hdr = [h.strip() for h in rows[0]]
        for r in rows[1:]:
            if not any(c.strip() for c in r): continue
            d = {hdr[i]: (r[i].strip() if i < len(r) else "") for i in range(len(hdr))}
            code = d.get("code", "").strip()
            if re.fullmatch(r"SH-\d+", code):
                d["_tab"] = {"noor": "Noor", "anvi-kavya": "ANVI X KAVYA"}[tab]
                out[code] = d
    return out

STORE_JSON = os.path.join(WORK, "store.json")
if "--refresh" in sys.argv or not os.path.exists(STORE_JSON):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from shopify_admin import gql
    Q = """query($c:String){products(first:100, after:$c){
      pageInfo{hasNextPage endCursor}
      nodes{id handle title status productType totalInventory tags createdAt
        featuredImage{url} images(first:50){nodes{id}} options{name values}
        variants(first:50){nodes{id title price availableForSale inventoryQuantity sku}}}}}"""
    rows, c = [], None
    while True:
        d = gql(Q, {"c": c})["products"]
        rows += d["nodes"]
        if not d["pageInfo"]["hasNextPage"]: break
        c = d["pageInfo"]["endCursor"]
    json.dump(rows, open(STORE_JSON, "w"), indent=1)
    print(f"[refreshed: {len(rows)} products from the store]")

store = json.load(open(STORE_JSON))
active = {p["title"]: p for p in store if p["status"] == "ACTIVE"}
# The store spelled this one with a lower-case "set"; apply-drive-catalogue
# tidies it to match the client's copy, so accept either spelling here.
for t, p in list(active.items()):
    if t.endswith(" set"): active.setdefault(t[:-4] + " Set", p)
drafts = [p for p in store if p["status"] == "DRAFT"]
folders = json.load(open(os.path.join(DATA, "drive-folders.json")))
files = json.load(open(os.path.join(DATA, "drive-files.json")))
sheet = sheet_rows()

keep, problems = {}, []
for code, title in DOC_MAP.items():
    p = active.get(title)
    if not p:
        problems.append(f"{code}: no active product titled {title!r}"); continue
    keep[code] = {"code": code, "title": title, "product": p,
                  "sheet": sheet.get(code), "photos": len(files.get(code, []))}
for code in sheet:
    if code not in DOC_MAP: problems.append(f"{code}: in the sheet but unmapped")
for code in folders:
    if code not in DOC_MAP and code not in SKIP: problems.append(f"{code}: folder with no mapping")

kept_titles = {v["title"] for v in keep.values()}
drop = [p for t, p in active.items() if t not in kept_titles]

json.dump({"keep": {k: {kk: vv for kk, vv in v.items() if kk != "product"} |
                    {"handle": v["product"]["handle"], "id": v["product"]["id"],
                     "price": v["product"]["variants"]["nodes"][0]["price"],
                     "type": v["product"]["productType"],
                     "images": len(v["product"]["images"]["nodes"]),
                     "available": any(x["availableForSale"] for x in v["product"]["variants"]["nodes"])}
                    for k, v in keep.items()},
           "drop_active": [{"title": p["title"], "handle": p["handle"], "id": p["id"],
                            "type": p["productType"]} for p in drop],
           # A draft whose code already has a real product is a duplicate of it
           # and goes. The eight with no product are the only record of those
           # folders, so they stay and become the products themselves.
           "drop_drafts": [{"title": p["title"], "id": p["id"]} for p in drafts
                           if p["title"].strip() in DOC_MAP],
           "hold_drafts": [{"title": p["title"], "id": p["id"],
                            "photos": len(files.get(p["title"].strip(), []))}
                           for p in drafts if p["title"].strip() in SKIP],
           "skip": SKIP, "problems": problems},
          open(os.path.join(WORK, "plan.json"), "w"), indent=1)

# apply-drive-catalogue reads the descriptions back out of here, so that it
# merges onto what the store actually has rather than a stale copy.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shopify_admin import gql as _gql
_ids = [v["product"]["id"] for v in keep.values()] + [p["id"] for p in drafts]
_out = {}
for _i in range(0, len(_ids), 20):
    for _n in _gql("query($ids:[ID!]!){nodes(ids:$ids){... on Product"
                   "{id title descriptionHtml}}}", {"ids": _ids[_i:_i + 20]})["nodes"]:
        _out[_n["id"]] = _n
json.dump(_out, open(os.path.join(WORK, "desc.json"), "w"), indent=1)

print(f"drive folders        {len(folders)}")
print(f"  mapped to a product{len(keep):>5}")
print(f"  client says skip   {len(SKIP):>5}")
print(f"sheet rows           {len(sheet)}  ({', '.join(sorted(sheet))})")
print(f"active products      {len(active)}  -> keep {len(keep)}, drop {len(drop)}")
held = [p for p in drafts if p["title"].strip() in SKIP]
print(f"drive-import drafts  {len(drafts)}  -> drop {len(drafts)-len(held)}, keep {len(held)} as products")
print("problems:", problems or "none")
print("\nsold-out among keepers:",
      [v['title'] for v in keep.values()
       if not any(x['availableForSale'] for x in v['product']['variants']['nodes'])])
