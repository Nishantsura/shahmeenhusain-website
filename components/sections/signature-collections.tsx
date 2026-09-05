"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { StageCard } from "@/components/ui/stage-card";

/**
 * "Our Design Stories" eyebrow → "Signature Collections" heading + blurb
 * + Shop Now, held in a fixed-width column beside a horizontally
 * scrolling rail of the store's Shop sub-categories (New, Lehenga Set,
 * Dress, Anarkalis, Kurta Set, Co-ords, Saree). The rule under the rail
 * doubles as a scroll-progress indicator instead of prev/next buttons —
 * the reference has no arrows, just the track.
 */
export function SignatureCollections({
  cards,
  shopAllHref = "/collections",
}: {
  cards: StageCard[];
  shopAllHref?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState({ ratio: 0, span: 1 });

  const measure = () => {
    const el = track.current;
    if (!el) return;
    const overflow = el.scrollWidth - el.clientWidth;
    const span = el.scrollWidth > 0 ? el.clientWidth / el.scrollWidth : 1;
    const ratio = overflow > 0 ? el.scrollLeft / overflow : 0;
    setProgress({ ratio, span: Math.min(1, span) });
  };

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [cards.length]);

  if (!cards.length) return null;

  return (
    <section className="bg-paper py-(--space-section)">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-stretch lg:gap-0">
        <div className="flex shrink-0 flex-col justify-center gap-4 px-5 md:px-10 lg:w-[380px] xl:w-[440px]">
          <p className="eyebrow">Our Design Stories</p>
          <h2 className="statement statement-tight">Signature Collections</h2>
          <p className="copy max-w-[42ch]">
            A curated journey through bridal, couture and festive edits —
            each collection tells a story woven with heritage details, hand
            embroidery and timeless silhouettes.
          </p>
          <Link
            href={shopAllHref}
            className="label mt-2 inline-flex w-fit items-center bg-ink px-8 py-[0.9rem] text-paper transition-opacity hover:opacity-80"
          >
            Shop Now
          </Link>
        </div>

        <div className="min-w-0 flex-1">
          <div
            ref={track}
            onScroll={measure}
            data-lenis-prevent
            className="flex snap-x snap-mandatory gap-6 overflow-x-auto pl-5 pr-5 [scrollbar-width:none] md:pl-10 md:pr-10 lg:pl-0 [&::-webkit-scrollbar]:hidden"
          >
            {cards.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                data-card
                className="group relative block aspect-[3/4] w-[240px] shrink-0 snap-start overflow-hidden bg-paper-deep sm:w-[280px] lg:w-[320px]"
              >
                <Image
                  src={card.image}
                  alt={card.title}
                  fill
                  sizes="(max-width: 640px) 240px, (max-width: 1024px) 280px, 320px"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
                />
                <span className="absolute inset-x-0 bottom-0 p-5 font-display text-2xl font-light text-paper">
                  {card.title}
                </span>
              </Link>
            ))}
          </div>

          <div className="relative mx-5 mt-8 h-px bg-rule md:mx-10 lg:ml-0">
            <div
              className="absolute inset-y-0 bg-ink"
              style={{
                left: `${progress.ratio * (1 - progress.span) * 100}%`,
                width: `${progress.span * 100}%`,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
