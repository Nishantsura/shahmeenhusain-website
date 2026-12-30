import {
  BookOpen,
  Crown,
  Flower,
  Flower2,
  Gem,
  Heart,
  LayoutGrid,
  Layers,
  MessageCircle,
  Shirt,
  Sparkles,
  Star,
  Tag,
  Truck,
  Wind,
  type LucideIcon,
} from "lucide-react";

/**
 * The house icon set.
 *
 * One module rather than one-off SVGs scattered through the components,
 * so the stroke weight stays uniform: every mark on the site is a
 * 24-unit hairline at 1.5, matching the header's search / account / bag
 * glyphs. `lucide-react` is already a dependency (the shadcn Sheet pulls
 * it in) and draws on the same grid at the same weight, so it supplies
 * the marks rather than a second, hand-drawn set.
 *
 * Note what is NOT here: brand marks. lucide dropped Instagram, Facebook
 * and X at v1, and a hand-drawn approximation of someone's logo beside
 * two real ones would look like a mistake — the footer's socials stay as
 * words.
 */

/** The weight every icon on this site is drawn at. */
export const HAIRLINE = 1.5;

/**
 * Nav icons are matched on the link, not hard-coded per menu entry.
 *
 * The drawer renders whatever the Shopify `header` menu holds (Online
 * Store → Navigation), falling back to FALLBACK_NAV only until that menu
 * exists. A lookup keyed by position or by a hard-coded title would go
 * blank — or worse, go wrong — the first time the client reorders the
 * menu or renames "Luxury Pret" in the admin. So each rule tests the
 * handle and the title together, and anything unrecognised still gets a
 * mark: an unknown entry in this menu is a collection of garments, so
 * the shirt is an honest default rather than a question mark.
 *
 * Specific before general — "ready to ship" must beat "saree" matching
 * nothing, and "new arrivals" must be tested before the bare "women"
 * that a Shopify handle like /collections/women-new-arrivals contains.
 */
const NAV_ICONS: Array<readonly [RegExp, LucideIcon]> = [
  [/new[-\s]?arrival|whats[-\s]?new/, Sparkles],
  [/bestseller|best[-\s]seller|trending/, Star],
  [/ready[-\s]?to[-\s]?ship|rts|in[-\s]stock/, Truck],
  [/luxury[-\s]?pret|\bpret\b|luxe/, Gem],
  [/bridal|wedding|trousseau/, Flower],
  [/lehenga/, Flower2],
  [/sharara|palazzo|co[-\s]?ord|set\b/, Layers],
  [/gown|anarkali/, Crown],
  [/saree|sari|drape/, Wind],
  [/sale|offer|discount/, Tag],
  [/story|discover|about|atelier|founder/, BookOpen],
  [/client[-\s]?love|testimonial|review/, Heart],
  [/contact|appointment|enquir/, MessageCircle],
  /* A department before the catalogue: every collection link contains
     "/collections/", so this rule has to be the narrow one — the index
     itself, or a "Shop All" — or it would claim the whole menu. */
  [/women|men|kids|girls|boys/, Shirt],
  [/\/collections(\s|$)|shop[-\s]?all/, LayoutGrid],
] as const;

/** The mark for a nav entry, chosen from its href and its title. */
export function navIcon(item: { href: string; title: string }): LucideIcon {
  const hay = `${item.href} ${item.title}`.toLowerCase();
  for (const [test, Icon] of NAV_ICONS) if (test.test(hay)) return Icon;
  return Shirt;
}

export type { LucideIcon };
