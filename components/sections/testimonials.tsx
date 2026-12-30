import Image from "next/image";
import { Star } from "lucide-react";

import { Carousel } from "@/components/sections/carousel";

/* ============================================================
   Testimonials — client voices, in a horizontal rail, alternating
   with atelier plates.
   ------------------------------------------------------------
   Type stays inside the design system: quotes run in `.copy`, names
   in `.label`, the source in `.eyebrow` — no oversized display serif.
   Cards are small; the plates are 2:3 (matching the source photos)
   so `object-cover` fits each image edge to edge with no crop.

   These are the house's real Google reviews, read from the Banjara
   Hills listing on 30 December 2026, replacing the placeholder copy
   AGENTS.md flagged. Three things about them:

   - They are STATIC on purpose. No Places API, no fetch at runtime:
     the client asked for the reviews as they stand, and a live feed
     would put whatever arrives next on the homepage unreviewed.
   - Each quote is one contiguous run of a review, verbatim, cut only
     at sentence boundaries, because the card is 220px wide on a phone
     and a longer excerpt is clipped mid-word. These are real people's
     words: nothing here is paraphrased, tidied, stitched together
     from two places in a review, or composed, and nothing may be. To
     add one, copy it from the listing — do not write it. The link
     above the rail is where the full text lives.
   - No dates. Google gives relative ones ("4 months ago") and a
     static component cannot keep those true.

   RATING is likewise a snapshot, and the whole point of printing the
   count beside it: "4.9 from 35" is checkable against the listing the
   link goes to, so a stale number is visibly stale rather than
   quietly wrong. Re-read both when you next touch this file.
   ============================================================ */

const LISTING_URL = "https://www.google.com/maps?cid=16385253379585701280";
const RATING = "4.9";
const REVIEW_COUNT = 35;

type Testimonial = {
  /** Verbatim, and contiguous — never two fragments joined. */
  quote: string;
  /** The reviewer's name exactly as Google shows it. */
  name: string;
};

const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "I adore Shahmeen Hussain's designs. They're so elegant, classy, understated, yet super fancy! I got a fiery orange lehenga from her.",
    name: "Alankrita Vankamamidi",
  },
  {
    quote:
      "I ordered a lehenga from the USA to be shipped to India, and it exceeded my expectations. The fit and length were spot on — no alterations needed at all.",
    name: "Ananya Malik",
  },
  {
    quote:
      "I ordered the green chikankari anarkali from Shahmeen online and she did an amazing job! She even got on a video call to verify all of my measurements.",
    name: "Sarah Egler",
  },
  {
    quote:
      "The emerald green lehenga I purchased was exquisite — beautifully crafted, impeccably tailored, and elegant in every detail.",
    name: "saishna goundar",
  },
  {
    quote:
      "She was so patient with my daughter's ideas and took time to ensure we were both happy with fabrics and fits. The quality of the Zardosi hand work is incredible.",
    name: "Yamuna kannan",
  },
  {
    quote:
      "The lehenga fit me absolutely perfectly, the tailoring was spot on, and the fabric quality is truly amazing.",
    name: "Divyanshi Dangayach",
  },
  {
    quote:
      "The dresses that she created for me was exactly what I wanted, they were all beautiful and very unique.",
    name: "Samy Lokanandi",
  },
  {
    quote:
      "A fairytale for every bride/bridal occasion. Romantic silhouettes, fit to perfection. Can't wait to have my some of my wedding trousseau designed by Shahmeen",
    name: "Sofiya Suujad",
  },
];

/** Existing atelier photography (all 2:3), reused rather than stock or
 *  fabricated client photos. */
const PLATES = ["/hero-arch-left.jpg", "/hero-jharokha.jpg", "/hero-arch-right.jpg"];

export function Testimonials() {
  // Drop a plate in after every second quote so the rail breathes without
  // needing one photo per testimonial.
  const cards: Array<
    | { type: "quote"; key: string; data: Testimonial }
    | { type: "image"; key: string; src: string }
  > = [];
  let plate = 0;
  TESTIMONIALS.forEach((data, i) => {
    cards.push({ type: "quote", key: `quote-${i}`, data });
    if (i % 2 === 1 && plate < PLATES.length) {
      cards.push({ type: "image", key: `image-${plate}`, src: PLATES[plate] });
      plate += 1;
    }
  });

  return (
    // `client-love` is the navbar "Client Love" anchor target; scroll-mt
    // keeps the fixed header from covering the heading on a hash jump.
    <section id="client-love" className="scroll-mt-header bg-paper section-y">
      <div className="container-edge mb-8">
        <p className="eyebrow">In Their Words</p>
        <h2 className="statement statement-tight mt-3 max-w-[18ch]">
          Something for every occasion
        </h2>

        {/* The rating belongs with the quotes: it is what tells a reader
            these are a public record rather than copy the house wrote
            about itself, and the link lets them check. */}
        <a
          href={LISTING_URL}
          target="_blank"
          rel="noopener"
          className="mt-5 inline-flex items-center gap-2.5 text-ink-soft transition-colors hover:text-ink"
        >
          <Stars />
          <span className="label">
            {RATING} from {REVIEW_COUNT} Google reviews
          </span>
        </a>
      </div>

      <Carousel>
        {cards.map((card) =>
          card.type === "quote" ? (
            <QuoteCard key={card.key} {...card.data} />
          ) : (
            <PlateCard key={card.key} src={card.src} />
          ),
        )}
      </Carousel>
    </section>
  );
}

/** Five filled marks. Decorative — the figure beside them carries the
 *  meaning for a screen reader. */
function Stars({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <span aria-hidden className="flex items-center gap-[3px]">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={`${className} fill-current`} strokeWidth={0} />
      ))}
    </span>
  );
}

function QuoteCard({ quote, name }: Testimonial) {
  return (
    <figure
      data-card
      className="flex aspect-[2/3] w-[220px] shrink-0 snap-start flex-col justify-between border border-rule bg-paper-deep p-6 sm:w-[240px] lg:w-[260px]"
    >
      <span aria-hidden className="font-serif text-2xl leading-none text-ink-mute">
        &ldquo;
      </span>
      <blockquote className="copy flex-1 overflow-hidden pt-4 text-fine">
        {quote}
      </blockquote>
      <figcaption className="mt-4 flex flex-col gap-1.5">
        <Stars className="h-2.5 w-2.5" />
        <span className="label text-ink">{name}</span>
        <span className="eyebrow">Google review</span>
      </figcaption>
    </figure>
  );
}

function PlateCard({ src }: { src: string }) {
  return (
    <div
      data-card
      className="relative aspect-[2/3] w-[220px] shrink-0 snap-start overflow-hidden bg-paper-deep sm:w-[240px] lg:w-[260px]"
    >
      <Image
        src={src}
        alt=""
        fill
        sizes="(max-width: 640px) 220px, (max-width: 1024px) 240px, 260px"
        className="object-cover"
      />
    </div>
  );
}
