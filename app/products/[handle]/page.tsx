import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductBuy } from "@/components/commerce/product-buy";
import { AskQuestionForm, ShareRow } from "@/components/commerce/product-extras";
import { ProductGallery } from "@/components/commerce/product-gallery";
import { Carousel } from "@/components/sections/carousel";
import { ProductCard } from "@/components/sections/product-card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { resolveHandle } from "@/lib/collection-aliases";
import { parseDescription } from "@/lib/product-copy";
import { getProduct, getProducts } from "@/lib/shopify";

export const revalidate = 3600;

/* Prerender the catalogue at build time; anything new is rendered on
   first request and then cached (dynamicParams defaults to true). */
export async function generateStaticParams() {
  const products = await getProducts({ first: 48 });
  return products.map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return { title: "Product" };

  return {
    title: product.title,
    description:
      product.description?.slice(0, 160) ||
      `${product.title} — handcrafted by Shahmeen Husain.`,
    openGraph: {
      title: product.title,
      images: product.featuredImage?.url ? [product.featuredImage.url] : [],
    },
  };
}

export default async function ProductPage({
  params,
}: PageProps<"/products/[handle]">) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) notFound();

  const images = product.images.length
    ? product.images
    : product.featuredImage
      ? [product.featuredImage]
      : [];

  const { lead, specs } = parseDescription(
    product.descriptionHtml,
    product.description,
  );

  const collectionHandle = resolveHandle(product.productType);

  const related = (await getProducts({ first: 8 }))
    .filter((p) => p.handle !== product.handle)
    .slice(0, 6);

  return (
    <>
      {/* Reference layout: a vertical thumbnail rail and one large image on
          the left, and on the right the whole information column — title,
          price, size, the two CTAs, then the accordions and share row. The
          gallery sticks while that column scrolls. On a phone the two
          columns simply stack, gallery first. */}
      <section className="container-edge grid gap-8 py-10 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] md:gap-12 md:py-14 lg:gap-16">
        <div className="md:sticky md:top-24 md:self-start">
          <ProductGallery images={images} title={product.title} />
        </div>

        <div>
          <nav className="eyebrow flex gap-2">
            <Link href="/collections" className="transition-colors hover:text-ink">
              Collections
            </Link>
            {product.productType ? (
              <>
                <span aria-hidden>—</span>
                {/* An unresolved handle falls through to the whole catalogue
                    rather than a dead end — see lib/collection-aliases. */}
                <Link
                  href={`/collections/${collectionHandle}`}
                  className="transition-colors hover:text-ink"
                >
                  {product.productType}
                </Link>
              </>
            ) : null}
          </nav>

          <h1 className="statement mt-4 text-[clamp(1.85rem,3.2vw,2.8rem)]">
            {product.title}
          </h1>

          <div className="mt-6">
            <ProductBuy product={product} />
          </div>

          <Accordion
            type="single"
            collapsible
            defaultValue="p-1"
            className="mt-10 border-t border-rule"
          >
            <Panel value="p-1" label="Description">
              {lead ? <p className="copy text-fine">{lead}</p> : null}
              {specs.length ? (
                <dl className="mt-4 border-t border-rule">
                  {specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="grid gap-1 border-b border-rule py-3 last:border-b-0 sm:grid-cols-[9rem_1fr] sm:gap-4"
                    >
                      <dt className="label text-ink">{spec.label}</dt>
                      <dd className="text-fine text-ink-soft">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              <p className="copy mt-4 text-fine">
                Cut on the house block, with ease allowed over the body
                measurements in the size chart. Nothing is stocked — every
                piece is made once you order it, so if none of the standard
                sizes is right, send us your own measurements and we cut to
                them at no extra cost. Model is 5&apos;7&quot; and wears a
                size S.
              </p>
            </Panel>

            <Panel value="p-2" label="Shipping Information">
              <p className="copy text-fine">
                Dispatched from Lucknow in three to four weeks;
                made-to-measure pieces add about a week. Shipping across India
                is complimentary, and we ship worldwide at cost.
              </p>
              <p className="copy text-fine">
                Standard sizes may be exchanged within seven days of delivery,
                unworn and with tags intact. Made-to-measure pieces are cut to
                one person and cannot be exchanged, which is why we call before
                cutting if a measurement reads unusual.
              </p>
            </Panel>

            <Panel value="p-3" label="Ask a Question">
              <AskQuestionForm productTitle={product.title} />
            </Panel>

            <Panel value="p-4" label="Manufacturer's Information">
              <dl className="border-t border-rule">
                {[
                  ["Marketed by", "Shahmeen Husain, Lucknow, Uttar Pradesh, India"],
                  ["Manufactured by", "Shahmeen Husain Atelier, Lucknow, India"],
                  ["Country of origin", "India"],
                  ["Care", "Dry clean only, by a specialist familiar with zardosi and chikankari."],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="grid gap-1 border-b border-rule py-3 last:border-b-0 sm:grid-cols-[9rem_1fr] sm:gap-4"
                  >
                    <dt className="label text-ink">{label}</dt>
                    <dd className="text-fine text-ink-soft">{value}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          </Accordion>

          <ShareRow title={product.title} />
        </div>
      </section>

      {related.length ? (
        <section className="border-t border-rule py-20">
          <div className="container-edge mb-10">
            <h2 className="statement statement-tight">You May Also Like</h2>
          </div>
          <Carousel>
            {related.map((p) => (
              <div
                key={p.id}
                data-card
                className="w-[72vw] shrink-0 snap-start sm:w-[42vw] lg:w-[23vw]"
              >
                <ProductCard product={p} />
              </div>
            ))}
          </Carousel>
        </section>
      ) : null}

      {product.productType ? (
        <section className="border-t border-rule">
          <div className="container-edge flex justify-center py-12">
            <Link
              href={`/collections/${collectionHandle}`}
              className="eyebrow inline-flex items-center gap-2 transition-colors hover:text-ink"
            >
              <span aria-hidden>←</span> Back to {product.productType}
            </Link>
          </div>
        </section>
      ) : null}
    </>
  );
}

/* The accordion items all take the same wrapper; naming it keeps the panel
   readable as a list of sections. Uppercase label, chevron from the ui
   component — matching the reference's plain accordion titles. */
function Panel({
  value,
  label,
  children,
}: {
  value: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <AccordionItem value={value} className="border-b border-rule">
      <AccordionTrigger className="py-4 text-ink hover:no-underline">
        <span className="label text-ink">{label}</span>
      </AccordionTrigger>
      <AccordionContent className="pb-5 [&>p:not(:last-child)]:mb-3">
        {children}
      </AccordionContent>
    </AccordionItem>
  );
}
