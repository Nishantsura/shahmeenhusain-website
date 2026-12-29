# Catalogue import

Both source catalogues are now in the new store (`iz3xtm-5x`). Written
29 Dec 2026 against the old store and the client's Dec 16 doc, and run
the same night.

## Done

| | Products | Images | Variants | Status |
|---|---|---|---|---|
| Old store | 61 | 304 | 419 | `ACTIVE` |
| Drive folders | 46 | 284 | — | `DRAFT`, tagged `drive-import` |

107 products, 588 images, every image `READY`, nothing failed.

The Dec 16 deltas are applied, by `scripts/apply-doc-changes.py`: three
renames, three Noor repricings, 30 products' sizes, and the two new Noor
outfits. All 63 outfits now carry XS, S, M, L, XL, XXL and 3XL in that
order — 441 variants, 63 x 7, with no 2XL left anywhere. The script is
idempotent and a second run reports nothing to do.

Four pieces needed a judgement the doc does not cover. They were sold
out in every size on the old store, and the doc tells us to add XS, so
the added XS would have been the only size a customer could buy on a
piece the house had withdrawn. The new size inherits its siblings'
state instead, which leaves 13 products fully sold out — the same 13
the doc's Status lines name. Putting any of them back on sale is one
change in the admin.

Still outstanding: the doc's replacement copy for all 63 outfits, the
Colour/Fabric/Embroidery/Includes metafields, smart collections, and
three client decisions (compare-at prices, XS measurements, delivery
time).

The earlier reconciliation, for the record:
Against the live store they now measure as: 19 products missing XS, 6
carrying `2XL` that should read `XXL`, 5 with `4XL`–`6XL` and 2 with
`3XS`/`2XS` to drop as made-to-measure, 9 missing `XXL` and 5 missing
`3XL`. Those line up exactly with the doc's per-product table, which is
the check that it is complete.

Access is a Dev Dashboard app, "Catalogue import", installed on the
store, with scopes `write_products`, `write_inventory` and
`read_locations`. It mints a 24-hour token per run from the client id
and secret in `.env.local`; there is no durable token to keep.

## What the sources actually are

The client's doc settles this in its own opening line:

> All details come from the current Shopify store. If something is not
> covered here, follow the store.

So the old store is the **base** and the doc is a **delta layer** on top
of it. The doc is not a catalogue; it is a patch. Three independent
counts confirm that reading:

| Check | Old store | Doc | Result |
|---|---|---|---|
| Products | 61 | "two new Noor outfits" | 63 ✓ |
| Fully sold out | 13 | 13 `Status` lines | 13 ✓ |
| Titled "Red …" | 2 | 2 renames Red → Maroon | 2 ✓ |

Reading the old store for this is reference use, not a dependency — the
same thing `AGENTS.md` already allows. Nothing at runtime points at it,
and the import copies every asset into the new store (see Photos).

### Reading the doc

The normal Google Docs URL renders to a canvas, so page text comes back
empty. Append `/mobilebasic` instead and the whole document is real HTML:

```
https://docs.google.com/document/d/<id>/mobilebasic
```

## Stage 1 — export the base (done)

`scripts/export-old-catalogue.py` pulls all 61 products over the old
store's public Storefront token into JSON: title, handle, type, tags,
description HTML, images, options and variants with prices.

```bash
set -a && . ./.env.local.old-store.bak && set +a && python3 -I scripts/export-old-catalogue.py
```

Two fields are **not** available on a Storefront token and must come
from elsewhere: `totalInventory` and `quantityAvailable` (they need
`unauthenticated_read_product_inventory`). Only `availableForSale`
is readable, which is enough — the 13 sold-out pieces are identifiable,
and stock counts are being set by hand anyway.

## Stage 2 — apply the delta, emit a reviewable file

Parse the doc's **Product copy** section and merge it over the base. The
copy is rigidly structured, one block per outfit, and parses cleanly:

```
<Product Name>

<description paragraph>

Price: ₹29,900          ← only on new/repriced
Colour: Soft White
Fabric: Georgette
Embroidery: Glass Beads and Thread
Includes: Blouse, Lehenga and Dupatta
Sizes: XS, S, M, L, XL, XXL, 3XL, Custom
Status: Sold out        ← only on the 13
```

Field coverage across the 63 blocks: `Sizes` 63, `Colour` 62,
`Includes` 53, `Embroidery` 49 + `Embroidery/Print` 8, `Fabric` 48,
`Status` 13, `Price` 2. Missing rows are deliberate — the doc says
"where a line such as Fabric is missing, the store does not list it, so
leave that row off the page."

Output a JSON/CSV the client can read in a spreadsheet **before**
anything is written to Shopify. This human gate is the point of splitting
stage 2 from stage 3.

### The size matrix is fully specified and self-checking

Target is seven sizes on every outfit: XS, S, M, L, XL, XXL, 3XL. The
doc's per-product table reconciles to exactly 63 on every column, which
makes it a hard validation gate rather than a guess:

| Size | In old store | Doc delta | Target |
|---|---|---|---|
| XS | 42 | +19 listed by name | 63 |
| S / M / L / XL | 61 | unchanged | 63 |
| XXL | 52 | +6 renamed from `2XL`, +3 Noor | 63 |
| 3XL | 56 | +3 Noor, +2 named | 63 |

Dropped entirely as now made-to-measure: `3XS` (2), `2XS` (2), `4XL` (5),
`5XL` (5), `6XL` (5). And `2XL` disappears — the doc is explicit: "Write
XXL everywhere, never 2XL."

**The import must assert this.** Any product not ending on exactly those
seven sizes is a bug, not a judgement call.

> **`Custom` is not a variant.** The copy lists "…, 3XL, Custom", but
> made-to-measure already works through cart line `attributes` against a
> base pattern size (`lib/size-guide.ts`, `basePatternSize()`). Creating
> a Custom variant would bypass that and send the atelier an order with
> no measurements on it.

### Other deltas

- Rename **Red Chikankari Pleated Dress Set** → Maroon, and **Red
  Chikankari Crop Top & Skirt** → Maroon.
- Noor prices: Gown ₹30,087 → **₹34,900**; Sharara Set and Lehenga Set
  ₹30,087 → **₹29,900** each. (Three repricings, not four.)
- Two new: **Noor Soft White Short-Sleeved Lehenga Set** ₹29,900 and
  **Noor Top & Palazzo Set** ₹24,900.
- Strip from every description: `Model is 5'7"…`, `at no extra cost`,
  and the dry-clean line.

## Stage 3 — write to Shopify over the Admin API

Use the Admin GraphQL API from a custom app in the new store, not a CSV
upload. The job is not a paste: it is base + delta + per-product variant
surgery, and it will need re-running after the first review. A script is
reviewable and idempotent; a CSV round-trip is neither, and CSV handles
metafields poorly.

Needs an Admin API access token with `write_products`, `write_inventory`
and `write_files` — a custom app, created in the new store's admin.
63 products is far below any rate limit.

### Structured attributes become metafields

Colour, Fabric, Embroidery and Includes go into metafields, not just
prose. The doc asks for them "as separate rows" on the product page and
for a colour filter, and neither works if they are buried in the
description HTML.

### Photos

Two sources, by design:

- **37 outfits have a Drive folder** under *SH - Pictures*, one folder
  per style code (`SH-033`, `SH-034`, …). The doc's **Photo folders**
  table maps code → outfit name → photo count, so the join key is the
  outfit name.
- **The other 26** use the photos on their original product page — i.e.
  the old store's CDN.

For the 26, pass the old CDN URLs to Shopify and it copies the bytes
into the new store's own CDN. The old store is then a one-time source
and not a runtime dependency, which is the line the brief draws.

Drive needs authentication, so the 37 cannot be fetched by URL. One
manual step: download *SH - Pictures* as a ZIP from Drive, and the
script uploads from disk via staged uploads.

Per the doc: full-length front view first, and alt text as
"<product name>, <view>".

## Stage 4 — collections

The fifteen collections I created are **manual**, so importing products
will not fill them. Convert the category ones to **smart collections**
with a tag condition, so they stay client-editable from the admin.

Tags in the old store need normalising first — they are inconsistent in
exactly the way the doc complains about:

- `productType` is split `Lehengas` (20) and `Lehenga` (9); the doc asks
  to "merge Lehenga and Lehengas".
- Tag `New Arrival` is capitalised and singular; the collection handle
  is `new-arrivals`.
- Tag `luxury pret` has a space; the handle is `luxury-pret`.

## Handles and SEO

Keep every old handle verbatim. The live `shahmeenhusain.com` product
URLs are indexed and the client's doc links to them, so if that domain
moves to this store, changing handles breaks both. Two are odd but
should still be preserved:

- `bottle-green-embroidered-sharara-set` → titled "Emerald Green …"
- `rust-orange-chikankari-palazzo-set-copy` → titled "Mocha Mousse …"

One exception: `product-1` (the Red/Maroon Chikankari Pleated Dress Set)
is junk. Give it a real handle and add a redirect.

The two renamed Red → Maroon products need redirects from their old
handles too.

## Decisions needed before stage 3

1. **Compare-at prices.** 53 of the 61 products carry one, so the store
   reads as 87% discounted. The doc says nothing about them. Carry them
   over, or drop them? This is a brand decision, not a technical one.
2. **XS has no measurements.** Every one of the 63 will offer XS, but
   the size chart starts at S and the doc flags the gap as open with
   Shahmeen. XS is purchasable and unmeasurable until she sends numbers.
3. **Delivery time.** Still four different answers across the doc
   (2–3 weeks, 10–15 days, 30–45 days, 3–4 weeks for Noor).

Items 2 and 3 are already on the doc's own "to confirm with Shahmeen"
list; item 1 is not, and came out of the export.

## Blockers to clear

- Admin API token for `iz3xtm-5x` (custom app).
- *SH - Pictures* downloaded as a ZIP.
- The three decisions above.
