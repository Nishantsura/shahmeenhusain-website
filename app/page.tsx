import { Hero } from "@/components/sections/hero";
import { SlideStage, type Slide } from "@/components/sections/slide-stage";
import { ProductRail } from "@/components/sections/product-rail";
import { CategorySplit } from "@/components/sections/category-split";
import { Testimonials } from "@/components/sections/testimonials";
import { EnquiryCta } from "@/components/sections/enquiry-cta";
import { SubscribePopup } from "@/components/sections/subscribe-popup";
import {
  getCollectionOrAll,
  getCollectionProducts,
  getProducts,
} from "@/lib/shopify";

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
  const [bridal, luxe, chikan, ready, women, dresses, bestsellers, gowns] =
    await Promise.all([
    getCollectionOrAll("lehengas", { first: 24 }),
    getCollectionOrAll("luxury-pret", { first: 24 }),
    getCollectionOrAll("chikankari", { first: 24 }),
    getCollectionOrAll("ready-to-ship", { first: 12 }),
    // The store's umbrella women's collection — every ethnic silhouette
    // (lehenga, sharara, anarkali, saree) in one feed, for the "Ethnic
    // Wear" split panel below.
    getCollectionOrAll("women", { first: 24 }),
    // Stand-in feed for the Gowns panel until a Gowns collection exists.
    getCollectionOrAll("dresses", { first: 12 }),
    /* Best Sellers and Gowns are fetched strictly — `getCollectionProducts`
       returns null rather than falling back to the whole catalogue, so a
       handle the store does not carry yields nothing instead of a rail of
       unrelated stock. Neither collection exists in Shopify yet; each has
       a real fallback below, and each switches to its own curated feed the
       day the collection is created, with no code change. */
    getCollectionProducts("bestsellers", { first: 12 }).catch(() => null),
    getCollectionProducts("gowns", { first: 12 }).catch(() => null),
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

  /* Best Sellers. The store has no `bestsellers` collection yet, so
     until it does this falls back to Shopify's own BEST_SELLING sort
     over the catalogue — real sales data, not a hand-picked stand-in,
     so the rail is honest on day one. Creating the collection in the
     admin silently takes precedence over the fallback. */
  const bestSellerProducts =
    bestsellers?.products.length
      ? bestsellers.products
      : await getProducts({ first: 12, sortKey: "BEST_SELLING" });

  /* Gowns. No `gowns` collection in the store either; the navbar already
     points its Gowns link at Dresses as a stand-in, so the homepage panel
     follows that same decision rather than inventing a third answer.
     Both repoint themselves the day the collection exists. */
  const gownsProducts = gowns?.products.length ? gowns.products : dresses.products;
  const gownsHref = gowns?.products.length ? "/collections/gowns" : "/collections/dresses";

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
      /* A frame lifted from the Chikankari film itself, so the poster
         matches the video it stands in for — the bridal hero still was
         doing that job and flashed the wrong garment before playback.
         Replace with the proper Chikankari cover art when it arrives. */
      poster: "/chikankari-poster.jpg",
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

      {/* Best Sellers — the house's strongest pieces, between the
          Chikankari banner and the category split. */}
      <ProductRail
        title="Best Sellers"
        href={bestsellers?.products.length ? "/collections/bestsellers" : "/collections/women"}
        products={bestSellerProducts.slice(0, 8)}
      />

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
            title: "Gowns",
            href: gownsHref,
            image:
              gownsProducts.find((p) => p.title.toLowerCase().includes("gown"))?.featuredImage
                ?.url ?? gownsProducts[0]?.featuredImage?.url,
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
