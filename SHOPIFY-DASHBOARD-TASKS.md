# Shopify Dashboard — Pending Tasks

A running list of everything that must be set up **in the Shopify admin**
(not in code) for the storefront to work as designed. We add to this as we
build and execute it **all at once near launch**.

- **Store:** `shahmeenhusain.myshopify.com`
- **Storefront API version:** `2024-10` (pinned in `.env.local`)
- **Last updated:** 2026-12-29

> How to use this file: when a code change assumes something in Shopify
> (a menu, a collection, a metafield, a product tag…), add it under
> **Open tasks** with enough detail to action it blind. Tick it off under
> **Done** once applied in the admin. Keep the **Reference** section current
> so we're not re-deriving handles each time.

---

## Open tasks

### 1. Create the navbar menu (`header`)
**Why:** the site navbar is driven by a dedicated Shopify menu so the team
can edit links without a deploy. Until it exists, the code renders a
hardcoded fallback that mirrors the intended design — so the site looks
correct now, but the links are **not** dashboard-editable until this menu is
created. (Ref: `app/layout.tsx` fetches `getMenu("header")`;
`components/layout/header.tsx` holds the fallback.)

**Steps — Online Store → Navigation → Add menu:**
1. Name the menu **exactly `Header`**. ⚠️ Shopify derives the handle from the
   title and it is **not** editable afterward — "Header" → handle `header`
   (which the code looks for). A different name = a different handle = the
   code won't find it.
2. Add these items — this is the **left** side of the bar (each links to a collection):
   - **New Arrivals** → collection *New Arrivals* (`new-arrival`)
   - **Women** → collection *women* (`women`)
     - nest underneath **Women** (drag right to indent):
       - **Lehengas** → *Lehengas* (`lehengas`)
       - **Sharara / Palazzo Set** → *Shararas* (`shararas`)
       - **Gowns** → *Dresses* (`dresses`) — _interim; repoint to a real Gowns collection once task 2 is done_
       - **Saree** → *Sarees* (`sarees`)
   - **Bestsellers** → collection *Bestsellers* (`bestsellers`) — _needs creating, task 3_
   - **Ready To Ship** → collection *READY TO SHIP* (`ready-to-ship`)
   - **Luxury Pret** → collection *Luxury Pret* (`luxury-pret`)
3. **Save.**

**Notes:**
- The navbar supports **one** dropdown level (a top item + its children).
  Any top-level item given children renders as a dropdown.
- Item **labels** come from Shopify once this menu exists — rename/reorder/
  add/remove freely. Very long labels take more room in the bar; eyeball
  after creating.
- **Fit:** the full left row shows at ≥1280px (below that it collapses to the
  hamburger). Five top items is about the ceiling next to the centred logo —
  if you add more, group some under a dropdown or they'll crowd the logo.
- The two **right-side** links — **Founder's Story** (→ `/discover`) and
  **Client Love** (→ home testimonials) — are **code-defined**, not part of
  this menu, because they point at site pages, not collections. To change
  them, edit `RIGHT_LINKS` in `components/layout/header.tsx` (not the dashboard).
- This menu controls **only the navbar**. The homepage rails read the
  separate `main-menu` — leave that as-is.

### 2. (Optional) Create a `Gowns` collection
**Why:** the store has no Gowns collection, so the navbar's "Gowns" link
currently points at *Dresses* as a stand-in.

**Steps — Products → Collections → Create collection:**
1. Title **Gowns** (handle auto-becomes `gowns`).
2. Set it **Automated** (e.g. *Product type is Gown*) or **Manual**, and add products.
3. **Save.**
4. The **homepage** needs no change: the Gowns split panel already asks for
   the `gowns` collection first and only falls back to *Dresses* when it
   does not resolve, so creating it switches the panel over by itself
   (within the 1-hour cache). Same for its link target.
5. Then repoint the navbar: in the `Header` menu (task 1), change the **Gowns**
   item's link from *Dresses* to *Gowns*. _(No code change needed once the
   `header` menu exists. If launching before the menu is created, the code
   fallback's Gowns href must be updated too — see `FALLBACK_NAV` in
   `components/layout/header.tsx`.)_

### 3. Create a `Bestsellers` collection
**Why:** the navbar has a **Bestsellers** link but the store has no such
collection, so `/collections/bestsellers` currently 404s.

**Steps — Products → Collections → Create collection:**
1. Title **Bestsellers** (handle auto-becomes `bestsellers`).
2. **Manual** (hand-pick the hero pieces) or **Automated** (e.g. a
   "Bestseller" product tag). Manual is usually right for a curated edit.
3. **Save.** No code change needed — the navbar link already points at
   `/collections/bestsellers`, and the **homepage Best Sellers rail**
   switches from the fallback to this curated feed on its own.

**Until it exists:** the homepage rail is *not* empty or faked — it runs on
Shopify's own `BEST_SELLING` sort across the catalogue, so it shows real
best-sellers by sales data and its "Explore More" points at `/collections/women`
rather than the 404. Creating the collection takes precedence automatically.
The navbar link, however, still 404s until this is done.

---

## Done

_Nothing applied yet._

---

## Reference — live collection handles

Pulled from the live store on 2026-09-05. Handle (URL slug) → Title.

| Handle | Title |
|---|---|
| `new-arrival` | New Arrivals |
| `new-arrivals` | Summer Spring'25 |
| `new` | New |
| `lehengas` | Lehengas |
| `shararas` | Shararas |
| `anarkalis` | Anarkalis |
| `sarees` | Sarees |
| `dresses` | Dresses |
| `co-ords` | Co-ords |
| `luxury-pret` | Luxury Pret |
| `chikankari` | Chikankari Edit |
| `ready-to-ship` | READY TO SHIP |
| `women` | women |
| `kids` | Kids |
| `sale` | Sale |
| `noor-1` | Noor |
| `fiori` | Fiori |
| `floret` | Floret |
| `summer-garden` | Summer Garden |
| `midnight-star` | Midnight Star |
| `ss-24` | Rosavera |
| `featured-product` | Featured product |

⚠️ **Lookalike handles** — easy to mix up: `new-arrival` (New Arrivals) vs
`new-arrivals` (Summer Spring'25) vs `new` (New).

### The other menu (`main-menu`)
Read-only reference of what `main-menu` contains today (drives the homepage
rails, **not** the navbar):
- **SHOP** → New · Lehenga Set · Dress · Anarkalis · Kurta Set · Co-ords · Saree
- **LUXURY PRET**
- **COLLECTIONS** → Noor · Summer Spring'25 · Chikankari Edit · Fiori · Summer Garden · Midnight Star · Rosavera
- **READY TO SHIP**

---

## How changes propagate

- Menus and collections are fetched with a **1-hour cache**
  (`revalidate = 3600`). Dashboard edits appear within ~1 hour, or
  immediately after a redeploy.
- Handles are auto-generated from titles but editable at
  Products → Collections → [collection] → **Search engine listing → URL handle**.
  Changing a handle changes the collection's URL — add a redirect when you do.
- Shopify **menu** handles are derived from the menu title and are **not**
  editable after creation.
