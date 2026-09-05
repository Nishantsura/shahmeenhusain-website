import { SlideStage, type Slide } from "@/components/sections/slide-stage";
import type { StageCard } from "@/components/ui/stage-card";

/**
 * Sequential full-bleed editorial panels, one collection at a time with
 * prev/next controls — the reference's "Hasini / Scent of Summer / Ruh"
 * story sequence. Same visual grammar as the hero, different controls
 * (arrows, no autoplay) and CTA copy.
 */
export function CollectionStories({ cards }: { cards: StageCard[] }) {
  if (!cards.length) return null;

  const slides: Slide[] = cards.map((card) => ({
    title: card.title,
    blurb: "An edit of considered pieces, ready to discover.",
    href: card.href,
    cta: "Discover Collection",
    image: card.image,
  }));

  return <SlideStage slides={slides} showArrows showDots={false} />;
}
