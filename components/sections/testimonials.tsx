import Image from "next/image";

import { Carousel } from "@/components/sections/carousel";

/* ============================================================
   Testimonials — client voices, alternating with atelier plates
   ------------------------------------------------------------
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

const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "Placeholder copy — replace with a verified client quote before this section goes live.",
    name: "Client name",
    attribute: "Bridal Lehenga",
  },
  {
    quote:
      "Placeholder copy — replace with a verified client quote before this section goes live.",
    name: "Client name",
    attribute: "Chikankari Anarkali",
  },
  {
    quote:
      "Placeholder copy — replace with a verified client quote before this section goes live.",
    name: "Client name",
    attribute: "Luxury Pret",
  },
];

/** Existing atelier photography, reused rather than stock or fabricated
 *  client photos. */
const PLATES = ["/hero-arch-left.jpg", "/hero-jharokha.jpg", "/hero-arch-right.jpg"];

export function Testimonials() {
  const cards = TESTIMONIALS.flatMap((testimonial, i) => [
    { type: "quote" as const, key: `quote-${i}`, ...testimonial },
    { type: "image" as const, key: `image-${i}`, src: PLATES[i % PLATES.length] },
  ]);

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
        {cards.map((card) => {
          const { key, ...rest } = card;
          return rest.type === "quote" ? (
            <QuoteCard key={key} {...rest} />
          ) : (
            <PlateCard key={key} src={rest.src} />
          );
        })}
      </Carousel>
    </section>
  );
}

function QuoteCard({ quote, name, attribute }: Testimonial) {
  return (
    <div
      data-card
      className="flex aspect-[4/5] w-[78vw] shrink-0 snap-start flex-col justify-between border border-rule bg-paper-deep p-[clamp(1.5rem,3vw,2.25rem)] sm:w-[320px] md:w-[360px]"
    >
      <span aria-hidden className="font-serif text-[3rem] leading-none text-ink-mute">
        &ldquo;
      </span>
      <p className="copy flex-1 pt-2 text-fine md:text-body">{quote}</p>
      <footer className="mt-6 flex flex-col gap-1">
        <span className="label text-ink">{name}</span>
        <span className="eyebrow">{attribute}</span>
      </footer>
    </div>
  );
}

function PlateCard({ src }: { src: string }) {
  return (
    <div
      data-card
      className="relative aspect-[4/5] w-[78vw] shrink-0 snap-start overflow-hidden bg-paper-deep sm:w-[320px] md:w-[360px]"
    >
      <Image
        src={src}
        alt=""
        fill
        sizes="(max-width: 767px) 78vw, 360px"
        className="object-cover"
      />
    </div>
  );
}
