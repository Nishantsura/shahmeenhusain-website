import Image from "next/image";

import { Carousel } from "@/components/sections/carousel";

/* ============================================================
   Testimonials — client voices, in a horizontal rail, alternating
   with atelier plates.
   ------------------------------------------------------------
   Type stays inside the design system: quotes run in `.copy`, names
   in `.label`, occasions in `.eyebrow` — no oversized display serif.
   Cards are small; the plates are 2:3 (matching the source photos)
   so `object-cover` fits each image edge to edge with no crop.

   The quotes below are placeholders — no client has supplied real
   testimonial copy yet. Swap in verified quotes (and, ideally, real
   client names) before this section goes live; see "Not wired up"
   in AGENTS.md.
   ============================================================ */

type Testimonial = {
  quote: string;
  name: string;
  attribute: string;
};

const PLACEHOLDER =
  "Placeholder copy — replace with a verified client quote before this section goes live.";

const TESTIMONIALS: Testimonial[] = [
  { quote: PLACEHOLDER, name: "Client name", attribute: "Bridal Lehenga" },
  { quote: PLACEHOLDER, name: "Client name", attribute: "Chikankari Anarkali" },
  { quote: PLACEHOLDER, name: "Client name", attribute: "Luxury Pret" },
  { quote: PLACEHOLDER, name: "Client name", attribute: "Festive Saree" },
  { quote: PLACEHOLDER, name: "Client name", attribute: "Reception Gown" },
  { quote: PLACEHOLDER, name: "Client name", attribute: "Kurta Set" },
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

function QuoteCard({ quote, name, attribute }: Testimonial) {
  return (
    <figure
      data-card
      className="flex aspect-[2/3] w-[220px] shrink-0 snap-start flex-col justify-between border border-rule bg-paper-deep p-6 sm:w-[240px] lg:w-[260px]"
    >
      <span aria-hidden className="font-serif text-2xl leading-none text-ink-mute">
        &ldquo;
      </span>
      <blockquote className="copy flex-1 pt-4 text-fine">{quote}</blockquote>
      <figcaption className="mt-4 flex flex-col gap-1">
        <span className="label text-ink">{name}</span>
        <span className="eyebrow">{attribute}</span>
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
