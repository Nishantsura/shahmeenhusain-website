import Image from "next/image";
import Link from "next/link";

import { Carousel } from "@/components/sections/carousel";
import type { StageCard } from "@/components/ui/stage-card";

/**
 * "Our Design Stories" eyebrow → "Signature Collections" heading + blurb
 * + a horizontal rail of garment-type category chips. Replaces the old
 * scroll-pinned/folding CollectionsStage, which doesn't exist in the
 * reference — the reference's category rail is a plain scrolling row.
 */
export function SignatureCollections({
  cards,
  shopAllHref = "/collections",
}: {
  cards: StageCard[];
  shopAllHref?: string;
}) {
  if (!cards.length) return null;

  return (
    <section className="bg-paper pt-(--space-section) pb-(--space-section)">
      <div className="container-edge mb-10 flex flex-col items-center text-center">
        <p className="eyebrow">Our Design Stories</p>
        <h2 className="statement mt-3">Signature Collections</h2>
        <p className="copy mt-4 max-w-[52ch]">
          A curated journey through bridal, couture and festive edits — each
          collection tells a story woven with heritage details, hand
          embroidery and timeless silhouettes.
        </p>
        <Link
          href={shopAllHref}
          className="label mt-6 inline-flex items-center bg-ink px-8 py-[0.9rem] text-paper transition-opacity hover:opacity-80"
        >
          Shop Now
        </Link>
      </div>

      <Carousel>
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            data-card
            className="group relative block aspect-[3/4] w-[160px] shrink-0 snap-start overflow-hidden bg-paper-deep sm:w-[190px]"
          >
            <Image
              src={card.image}
              alt={card.title}
              fill
              sizes="190px"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
            />
            <span className="label absolute inset-x-0 bottom-0 p-4 text-paper">
              {card.title}
            </span>
          </Link>
        ))}
      </Carousel>
    </section>
  );
}
