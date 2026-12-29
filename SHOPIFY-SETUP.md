# Shopify — new store setup

The storefront is moving to a **new Shopify account**, created under a new
email. Nothing here is linked to the old `shahmeenhusain.myshopify.com`
store any more: treat that store as reference data only, not as something
the site reads.

- **Old store:** `shahmeenhusain.myshopify.com` — *not used.* Source for
  product copy, prices and photos while we migrate, then done with.
- **New store:** `iz3xtm-5x.myshopify.com` — created 2026-12-29, Headless
  channel installed, storefront "My Store Headless", token in `.env.local`.
  Still named "My Store" and marked *Not ready to sell*: rename it and
  finish setup before launch.
- **Last updated:** 2026-12-29

> The code is store-agnostic. `SHOPIFY_STORE_DOMAIN` has **no default** —
> if it is unset the storefront fails loudly rather than silently serving
> the old catalogue. Pointing at the new store is an env change, not a
> code change.

---

## Phase A — stand the store up ✅ done

Kept for the record, and for standing up a second environment.

1. **Create the store.** Sign up at shopify.com with the new email.
   Set the address to the Hyderabad atelier (see `lib/brand.ts`), currency
   **INR**, and the store's own timezone.
2. **Install the Headless channel and create a storefront.**
   This is Shopify's documented route for a storefront you host yourself
   ([getting started](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/getting-started)).
   Do **not** use the Partner dev dashboard's "Create an app": that builds
   a distributable app needing an OAuth install flow, and it does not hand
   you a Storefront API token.

   In the **store admin**: install the **Headless** channel from the
   Shopify App Store → **Create storefront** → under **Manage API access**,
   beside **Storefront API**, click **Manage** → copy the **public access
   token** from the Credentials card.

   Take the *public* token, not the private one: `lib/shopify/client.ts`
   sends `X-Shopify-Storefront-Access-Token`, which is the public-token
   header. The private token uses `Shopify-Storefront-Private-Token` and
   would need a code change for no benefit — every call is server-side
   either way, and the public token is read-only by design.

   Under **Storefront API permissions**, confirm: read product listings,
   read product inventory, read content (this one drives the navigation
   menu) and read/write checkouts (the cart).
3. **Fill `.env.local`:**
   ```
   SHOPIFY_STORE_DOMAIN=<new-store>.myshopify.com
   SHOPIFY_API_VERSION=2024-10
   SHOPIFY_STOREFRONT_TOKEN=<storefront token>
   SHOPIFY_CURRENCY=INR
   ```
4. **Remove the store password** once the catalogue is in, or the
   Storefront API returns nothing to an unauthenticated caller.
   ⚠️ **Still to do.** The store is new and not yet sellable.

---

## Phase B — collections the site asks for by name

These handles are referenced in code. A handle that does not resolve
degrades gracefully (see notes), but the site is not finished until they
exist. Handles are derived from the title — check each one under
**Search engine listing → URL handle** after creating.

| Handle | Title | Used by | If missing |
|---|---|---|---|
| `lehengas` | Lehengas | homepage hero, split panel | falls back to whole catalogue |
| `luxury-pret` | Luxury Pret | homepage | falls back to whole catalogue |
| `chikankari-edit` | Chikankari Edit | homepage banner | falls back to whole catalogue |
| `ready-to-ship` | READY TO SHIP | homepage rail | falls back to whole catalogue |
| `women` | women | split panel, Best Sellers link | falls back to whole catalogue |
| `dresses` | Dresses | Gowns panel stand-in | panel drops out |
| `bestsellers` | Bestsellers | homepage rail | falls back to Shopify's BEST_SELLING sort |
| `gowns` | Gowns | Gowns panel | falls back to `dresses` |

Also created, since the navbar and collection index expect the shape:
`new-arrivals`, `shararas`, `anarkalis`, `sarees`, `co-ords`, `kids`,
`sale`.

> **Handles follow Shopify's own derivation, not the old store's.**
> The old store had `chikankari` and `new-arrival`; titling a collection
> "Chikankari Edit" or "New Arrivals" here yields `chikankari-edit` and
> `new-arrivals`. The code was changed to match rather than the handles
> being hand-edited back: nothing on a new store has SEO history worth
> preserving, and a hand-edited handle is a trap for whoever next deletes
> and recreates the collection — they would get Shopify's version again
> and the section would silently fall back.

## Phase C — the navbar menu

The navbar reads a Shopify menu so the team can edit links without a
deploy. Until it exists the header renders a hardcoded fallback that
mirrors the intended design — the site looks right, but the links are not
dashboard-editable. (`app/layout.tsx` fetches `getMenu("header")`;
`components/layout/header.tsx` holds `FALLBACK_NAV`.)

**Online Store → Navigation → Add menu.** Name it exactly **`Header`**.
⚠️ Shopify derives the handle from the title and it is **not** editable
afterward — "Header" → `header`, which is what the code looks for.

Items, left side of the bar:

- **New Arrivals** → `new-arrivals`
- **Women** → `women`, with children nested underneath:
  Lehengas (`lehengas`) · Sharara / Palazzo Set (`shararas`) ·
  Gowns (`gowns`) · Saree (`sarees`)
- **Bestsellers** → `bestsellers`
- **Ready To Ship** → `ready-to-ship`
- **Luxury Pret** → `luxury-pret`

Notes:
- One dropdown level only. Any top-level item with children renders as a
  dropdown.
- The full left row shows at ≥1280px; below that it collapses to the
  hamburger. Five top items is about the ceiling beside the centred logo.
- The two right-side links — **Founder's Story** (`/discover`) and
  **Client Love** (home testimonials) — are code-defined in `RIGHT_LINKS`,
  because they point at site pages rather than collections.

---

## Phase D — the catalogue

63 outfits. Copy, prices, sizes and photo mapping are all in the client's
change doc; the photos are in the **SH - Pictures** Drive folder, named by
style code. 37 outfits map to a folder; the other 26 use their original
product-page photos.

- Sizes are **XS, S, M, L, XL, XXL, 3XL** plus Custom. Write **XXL**,
  never 2XL. Anything outside that range is made-to-measure now, so do
  not recreate 3XS, 2XS, 4XL, 5XL or 6XL as variants.
- Two renames: *Red Chikankari Pleated Dress Set* → **Maroon** …, and
  *Red Chikankari Crop Top & Skirt* → **Maroon** ….
- Two new Noor pieces: **Noor Soft White Short-Sleeved Lehenga Set**
  (₹29,900) and **Noor Top & Palazzo Set** (₹24,900).
- Noor repricing: Soft White Gown ₹34,900; Sharara Set and Lehenga Set
  ₹29,900 each.
- Keep the 13 sold-out pieces sold out.
- Photos: full-length front view first, so head and hem are not cropped.
  Alt text is product name plus view — "Kavya Lehenga Set, back view".
- Upload replacement photos **to the product in Shopify**, not only into
  the site's `public/`.

## Phase E — pages, policies and tracking

- Four policy pages, each its own page — Return & Exchange, Shipping,
  Terms, Privacy. All four footer links currently point at `/contact`.
  Copy is in the change doc; Terms and Privacy come from the old store.
- Re-add the **Meta Pixel** and **Google tags** that were on the old
  store. They are not on this site.
- Sitemap, `robots.txt` and product structured data — missing, needed for
  the Google listing.
- Customer accounts: the account icon currently 404s. Point it at the new
  store's customer login once accounts are enabled.

---

## Still open with Shahmeen

- **XS measurements.** The chart in `lib/size-guide.ts` runs S–3XL
  because the house has never published XS. Garments carry an XS option,
  so an XS order currently resolves to the S block. Add the row when the
  numbers arrive — nothing else needs to change.
- **Delivery time.** Four different answers are in circulation: product
  pages say dispatched in 2–3 weeks, the shipping policy says delivered in
  10–15 days in India, the terms say 30–45 days, and the Noor price sheet
  says 3–4 weeks. The site currently says 2–3 weeks everywhere
  (`lib/brand.ts`).

## Before launch

- [ ] Search the whole repo for `Raleway`, `Lucknow`, `XXXXXXXXX`,
      `Placeholder` and `Road No. 12`. None should remain.
- [ ] One real test order on a phone, in a standard size.
- [ ] One with custom measurements — check they arrive on the Shopify order.
- [ ] Open every menu and footer link.
- [ ] Testimonials still carry placeholder quotes; swap in the brand's
      Google reviews.
- [ ] Search, the contact form, Ask a Question and the newsletter are all
      cosmetic. Each needs a backend.
