"""Make the new store carry the Drive catalogue and nothing else.

Run scripts/reconcile-drive-catalogue.py --refresh first: it reads the live
store, joins it to the Drive folders and the client's sheet, and writes the
plan this script applies.

  1  rewrite the 9 products the Dec 30 sheet covers, from the sheet
  2  normalise productType  (Lehenga -> Lehengas, Lehenga Set -> Lehengas)
  3  tag the keepers: drive-code:SH-0xx, and needs-info where fields are missing
  4  archive the 25 old-site products that have no Drive folder
  5  delete the 46 SH-0xx placeholder drafts the import created
  6  put the 7 sold-out keepers back on sale          (--on-sale)

Idempotent: every step reads the live state first.
    set -a && . ./.env.local && set +a
    python3 -I scripts/reconcile-drive-catalogue.py --refresh
    python3 -I scripts/apply-drive-catalogue.py [--dry-run] [--on-sale]
"""
import argparse, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shopify_admin import gql

import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "scripts", "data")
WORK = os.environ.get("CATALOGUE_WORK", "/tmp/shahmeen-catalogue")
os.makedirs(WORK, exist_ok=True)

plan = json.load(open(os.path.join(WORK, "plan.json")))
desc = json.load(open(os.path.join(WORK, "desc.json")))
store = {p["id"]: p for p in json.load(open(os.path.join(WORK, "store.json")))}

# The old store typed the same garment four ways (Lehenga / Lehengas /
# Dresses for a sharara set). The shape of a piece is in its name, so the
# type is derived from the title and the whole catalogue agrees. Order
# matters: the first pattern that matches wins.
TYPE_RULES = [
    (r"\bSaree\b", "Sarees"), (r"\bGown\b", "Gowns"),
    (r"\bSharara Set\b", "Sharara Set"),
    (r"\bAnarkali Dress\b", "Dresses"), (r"\bAnarkali\b", "Anarkali"),
    (r"\bPalazzo\b|\bCrop Top\b|\bTop &\b|\bCo-?ord\b", "Co-ords"),
    (r"\bLehenga\b|\bBlouse & Skirt\b", "Lehengas"),
    (r"\bDress\b", "Dresses"),
]
def product_type(title, fallback):
    for pat, t in TYPE_RULES:
        if re.search(pat, title, re.I): return t
    return fallback

# The store's own titles, tidied where they disagree with the client's copy.
TITLE_FIX = {"Lemon Green Palazzo set": "Lemon Green Palazzo Set"}
# Rows the sheet defines. A keeper the sheet does not cover has no source for
# the last five, which is what `needs-info` marks.
SHEET_ROWS = [
    ("Fabric", "Fabric"), ("Colour", "Color"), ("Embroidery/Print", "Embroidery/Print"),
    ("Length", "Length of lehenga"), ("Can-can", "Can-Can"),
    ("Made to measure", "Customisation as per size"), ("Delivery time", "Delivery time"),
    ("Colour customisation", "Customisation of color as per neelam shade card"),
]
GAP_ROWS = ["Components", "Length", "Can-can", "Made to measure", "Delivery time",
            "Colour customisation"]

def clean(s): return re.sub(r"\s+", " ", (s or "").replace("\n", " ")).strip()
def esc(s):
    """A bare & from the sheet has to be escaped; one already written as an
    entity by the old store must not be escaped twice."""
    return re.sub(r"&(?!#?\w+;)", "&amp;", s)
def plain(h): return re.sub(r"&nbsp;|\s+", " ", re.sub("<[^>]+>", " ", h or "")).strip()

SPEC = re.compile(r"^([A-Za-z][A-Za-z/&' -]{1,24}):\s*(.+)$")

def parse(html):
    """Same shape lib/product-copy.ts reads: a lead, then `Label: value` <p>s."""
    lead, specs = [], {}
    blocks = re.findall(r"<p\b[^>]*>([\s\S]*?)</p>", html or "", re.I) or [html or ""]
    for block in blocks:
        # Two products write their spec rows as one paragraph of <br>-separated
        # lines; the rest write a paragraph each. Split so both reach the same
        # place, exactly as lib/product-copy.ts does for the storefront.
        for part in re.split(r"<br\s*/?>", block, flags=re.I):
            t = plain(part)
            if not t: continue
            m = SPEC.match(t)
            if m: specs[m.group(1).strip()] = m.group(2).strip()
            else: lead.append(t)
    return " ".join(lead), specs

def nice(label, value):
    v = clean(value)
    if label in ("Can-can", "Made to measure"):
        return "Yes" if v.lower().startswith("y") else "No"
    if label == "Colour customisation":
        return "Yes, to the Neelam shade card" if v.lower().startswith("y") else "No"
    if label == "Length": return f"{int(float(v))} inches" if re.fullmatch(r"[\d.]+", v) else v
    return v

def html_for(lead, specs):
    out = [f"<p><span>{esc(lead)}</span></p>"] if lead else []
    out += [f"<p><span>{esc(k)}: {esc(v)}</span></p>" for k, v in specs.items() if v]
    return "\n".join(out)

def run(mutation, variables, path):
    d = gql(mutation, variables)
    for key in path: d = d[key]
    errs = d.get("userErrors") or []
    if errs: raise RuntimeError(json.dumps(errs))
    return d

P_UPDATE = """mutation($input:ProductInput!){productUpdate(input:$input){
  product{id} userErrors{field message}}}"""
P_DELETE = """mutation($input:ProductDeleteInput!){productDelete(input:$input){
  deletedProductId userErrors{field message}}}"""
V_UPDATE = """mutation($productId:ID!,$variants:[ProductVariantsBulkInput!]!){
  productVariantsBulkUpdate(productId:$productId,variants:$variants){
    product{id} userErrors{field message}}}"""

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--on-sale", action="store_true")
    a = ap.parse_args()
    say = (lambda *x: print("  would", *x)) if a.dry_run else (lambda *x: print("  ", *x))

    print("1/6  product copy, type and tags")
    for code, k in sorted(plan["keep"].items()):
        p = store[k["id"]]
        lead, specs = parse(desc[k["id"]]["descriptionHtml"])
        s = k.get("sheet")
        if s:
            # The sheet's Description is a shorthand line; several products
            # already carry a written sentence from the old site. Keep whichever
            # says more, which means the sheet only supplies a lead where the
            # product never had one.
            sheet_lead = clean(s["Description"])
            if len(sheet_lead) > len(lead): lead = sheet_lead
            merged = {}
            for label, col in SHEET_ROWS:
                if label == "Embroidery/Print" and "Embroidery" in specs and not clean(s.get(col, "")):
                    merged["Embroidery"] = specs["Embroidery"]; continue
                v = nice(label, s.get(col, ""))
                if v: merged[label] = v
                elif label in specs: merged[label] = specs[label]
            # Component names read better than a count; keep the store's own
            # wording where it has one, fall back to the sheet's number.
            comp = specs.get("Components") or specs.get("Includes")
            n = clean(s.get("No. of components in a set", ""))
            if comp: merged["Components"] = comp
            elif n: merged["Components"] = f"{int(float(n))} piece" + ("s" if float(n) > 1 else "")
            order = ["Fabric", "Colour", "Embroidery/Print", "Embroidery", "Components",
                     "Length", "Can-can", "Made to measure", "Delivery time",
                     "Colour customisation"]
            specs = {k2: merged[k2] for k2 in order if k2 in merged}
        tags = [t for t in p["tags"] if not t.startswith("drive-code:") and t != "needs-info"]
        tags.append(f"drive-code:{code}")
        missing = [r for r in GAP_ROWS if r not in specs]
        if missing: tags.append("needs-info")
        inp = {"id": k["id"], "tags": sorted(set(tags))}
        new_type = product_type(k["title"], p["productType"])
        if new_type != p["productType"]: inp["productType"] = new_type
        new_title = TITLE_FIX.get(p["title"])
        if new_title: inp["title"] = new_title
        body = html_for(lead, specs)
        if s and body != (desc[k["id"]]["descriptionHtml"] or "").strip():
            inp["descriptionHtml"] = body
        say(f"{code} {k['title'][:40]:40} type={new_type:9} "
            f"{'copy ' if 'descriptionHtml' in inp else '     '}"
            f"{'needs-info' if missing else 'complete'}")
        if not a.dry_run: run(P_UPDATE, {"input": inp}, ["productUpdate"])

    print(f"\n2/6  the {len(plan['hold_drafts'])} folders with no product of their own")
    # The client's Dec 16 doc said not to list these; the client has since asked
    # for every Drive folder to appear. There is no name, price, copy or size
    # run for them anywhere in either source, so they carry the photographs and
    # a stated gap, and stay out of the storefront until a name and a price
    # arrive. A product at 0.00 with one unnamed variant would otherwise be
    # orderable for nothing.
    for d in sorted(plan["hold_drafts"], key=lambda x: x["title"]):
        code = d["title"].strip()
        note = ("The client's document lists this folder as the same outfit and "
                "photographs as SH-093." if code == "SH-100" else
                "The client's document listed this folder as not being carried.")
        body = html_for(
            f"Need more info from the client. {note} The {d['photos']} photographs "
            f"in Drive folder {code} are attached; the name, price, fabric, colour, "
            f"embroidery, components and size run are all still to come.",
            {"Need more info": "Name, price, fabric, colour, embroidery, components, sizes"})
        say(f"{code} need-more-info block, {d['photos']} photos, stays unpublished")
        if not a.dry_run:
            run(P_UPDATE, {"input": {"id": d["id"], "descriptionHtml": body,
                                     "tags": sorted({"drive-import", code,
                                                     f"drive-code:{code}", "needs-info"})}},
                ["productUpdate"])

    print(f"\n3/6  archive {len(plan['drop_active'])} old-site products")
    for p in sorted(plan["drop_active"], key=lambda x: x["title"]):
        say("archive", p["title"])
        if not a.dry_run:
            run(P_UPDATE, {"input": {"id": p["id"], "status": "ARCHIVED"}}, ["productUpdate"])

    print(f"\n4/6  delete {len(plan['drop_drafts'])} duplicate placeholder drafts")
    for p in sorted(plan["drop_drafts"], key=lambda x: x["title"]):
        say("delete", p["title"])
        if not a.dry_run:
            run(P_DELETE, {"input": {"id": p["id"]}}, ["productDelete"])

    print("\n5/6  back on sale")
    if not a.on_sale:
        print("   skipped (pass --on-sale)")
    else:
        for code, k in sorted(plan["keep"].items()):
            if k["available"]: continue
            p = store[k["id"]]
            vs = [{"id": v["id"], "inventoryPolicy": "CONTINUE"} for v in p["variants"]["nodes"]]
            say("on sale", k["title"])
            if not a.dry_run:
                run(V_UPDATE, {"productId": k["id"], "variants": vs},
                    ["productVariantsBulkUpdate"])

    print("\n6/6  done")

main()
