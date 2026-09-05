import { Hero } from "@/components/sections/hero";
import { SlideStage, type Slide } from "@/components/sections/slide-stage";
import { ProductRail } from "@/components/sections/product-rail";
import { SignatureCollections } from "@/components/sections/signature-collections";
import { CategorySplit } from "@/components/sections/category-split";
import { Testimonials } from "@/components/sections/testimonials";
import { EnquiryCta } from "@/components/sections/enquiry-cta";
import { SubscribePopup } from "@/components/sections/subscribe-popup";
import type { StageCard } from "@/components/ui/stage-card";
import { getCollectionOrAll, getCollectionsIndex, getMenu } from "@/lib/shopify";

type Category = { title: string; blurb: string; href: string; image?: string };

// Rebuild the home page at most once an hour; product data rarely
// changes faster than that and this keeps it served from cache.
export const revalidate = 3600;

const firstImage = (products: { featuredImage?: { url: string } | null }[]) =>
  products.find((p) => p.featuredImage?.url)?.featuredImage?.url;

export default async function HomePage() {
  // The three collections in the arcade, plus Ready to Ship, fetched in
  // parallel on the server. All four handles resolve against the live
  // store — nothing here is a marketing word standing in for a
  // collection that does not exist.
  const [bridal, luxe, chikan, ready, women, allCollections, menu] = await Promise.all([
    getCollectionOrAll("lehengas", { first: 24 }),
    getCollectionOrAll("luxury-pret", { first: 24 }),
    getCollectionOrAll("chikankari", { first: 24 }),
    getCollectionOrAll("ready-to-ship", { first: 12 }),
    // The store's umbrella women's collection — every ethnic silhouette
    // (lehenga, sharara, anarkali, saree) in one feed, for the "Ethnic
    // Wear" split panel below.
    getCollectionOrAll("women", { first: 24 }),
    // Every real collection in the store, for cover art.
    getCollectionsIndex({ first: 40 }),
    // The store's own navigation — the same menu the header renders, so
    // the homepage rails and the navbar dropdowns can never drift.
    getMenu(),
  ]);

  const hero: Category = {
    title: "Bridal",
    blurb:
      "Handcrafted lehengas and ensembles for the day everything changes — zardozi, dabka and thread work laid entirely by hand.",
    href: "/collections/lehengas",
    image: firstImage(bridal.products),
  };

  const luxuryPret: Category = {
    title: "Luxury Pret",
    blurb:
      "Ready-to-wear with couture hands — refined silhouettes finished to the same standard as the made-to-order floor.",
    href: "/collections/luxury-pret",
    image: firstImage(luxe.products),
  };

  const chikankari: Category = {
    title: "The Chikankari Edit",
    blurb: "Shadow work and jaali, laid entirely by hand.",
    href: "/collections/chikankari",
    image: firstImage(chikan.products),
  };

  // Cover art, looked up by handle against the live store.
  const byHandle = new Map(allCollections.map((c) => [c.handle, c]));

  /**
   * Turn one of the navbar's dropdown menus into a rail of cards, so a
   * homepage row shows exactly what its navbar counterpart lists — same
   * collections, same labels, same order. A child only becomes a card
   * when its collection resolves and carries a cover, so the rail can
   * never lead to a blank grid.
   */
  const menuRail = (title: string): StageCard[] => {
    const top = menu?.find((m) => m.title.trim().toLowerCase() === title);
    return (top?.items ?? [])
      .map((child) => {
        const handle = child.href.match(/\/collections\/([^/?#]+)/)?.[1];
        const cover = handle ? byHandle.get(handle)?.cover?.url : undefined;
        return cover ? { title: child.title, href: child.href, image: cover } : null;
      })
      .filter((c): c is StageCard => Boolean(c));
  };

  // The shop rail mirrors the navbar's "Shop" dropdown, straight from
  // the store's menu.
  const shopCards = menuRail("shop");

  // Portrait for the early-access card — a bridal look, falling back to
  // Luxury Pret if the first bridal image is missing.
  const subscribeImage = hero.image ?? luxuryPret.image;

  // Second full-bleed banner, further down the page — the reference's
  // pattern of a second single-slide stage between the first product
  // rail and the storytelling sections.
  const chikankariBanner: Slide[] = [
    {
      title: chikankari.title,
      blurb: chikankari.blurb,
      href: chikankari.href,
      video: "/Chikenkari video.mp4",
      poster: "/hero-poster.jpg",
    },
  ];

  return (
    <>
      <Hero title={hero.title} blurb={hero.blurb} href={hero.href} />

      <SubscribePopup image={subscribeImage} />

      {/* Ready to Ship is promoted out of the stack at the foot of the
          page: it is the only thing on the site a visitor can buy today,
          so it should not be the last carousel they reach. */}
      <ProductRail
        title="Ready to Ship"
        href="/collections/ready-to-ship"
        products={ready.products.slice(0, 10)}
      />

      {chikankariBanner.length ? (
        <SlideStage slides={chikankariBanner} showDots={false} />
      ) : null}

      <SignatureCollections cards={shopCards} shopAllHref="/collections/women" />

      {/* The reference's Womenswear/Menswear split — the house has no
          menswear line, so the two panels carry Lehengas and Ethnic
          Wear instead: the two registers the "Bridal"/"Luxury Pret"
          framing above doesn't say outright. Each image is pinned to a
          specific product rather than a collection's first listing, so
          a catalog reorder can't swap in an off-register photo (Luxury
          Pret's own feed, for instance, leads with a western-silhouette
          gown shot) — with a fallback to that first listing if the
          named product is ever retired. */}
      <CategorySplit
        panels={[
          {
            title: "Lehengas",
            href: "/collections/lehengas",
            image:
              bridal.products.find((p) => p.title === "Scarlet Lehenga Set")?.featuredImage?.url ??
              bridal.products[1]?.featuredImage?.url,
          },
          {
            title: "Ethnic Wear",
            href: "/collections/women",
            image:
              women.products.find((p) => p.title === "Ivory Mint Sharara Set")?.featuredImage
                ?.url ?? women.products[1]?.featuredImage?.url,
          },
        ]}
      />

      <Testimonials />

      <EnquiryCta />
    </>
  );
}
