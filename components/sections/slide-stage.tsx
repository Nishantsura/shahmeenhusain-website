"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type Slide = {
  title: string;
  blurb: string;
  href: string;
  cta?: string;
  image?: string;
  /** Portrait crop of `image`, shown below md. The shoot is vertical, so a
      single landscape crop loses the garment on a phone. */
  imageMobile?: string;
  video?: string;
  poster?: string;
};

const AUTO_MS = 7000;
/** A horizontal drag past this many px counts as a swipe, not a tap. */
const SWIPE_PX = 60;

/**
 * Full-bleed slide sequence — one photograph or film per slide, a
 * bottom-left text block, crossfade between slides. Shared by the
 * homepage hero (autoplay, dot pagination) and the collection-stories
 * section further down the page (prev/next arrows, no autoplay) — the
 * reference uses the same visual grammar for both, just with different
 * controls and copy register.
 */
export function SlideStage({
  slides,
  autoplay = false,
  showDots = true,
  showArrows = false,
  className,
}: {
  slides: Slide[];
  autoplay?: boolean;
  showDots?: boolean;
  showArrows?: boolean;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const startX = useRef<number | null>(null);
  const count = slides.length;

  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // A viewer who has asked for less motion should not get an
  // auto-advancing carousel — the slide holds until they act on it.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  const go = (to: number) => setIndex(((to % count) + count) % count);

  useEffect(() => {
    if (!autoplay || paused || reduced || count < 2) return;
    const id = window.setTimeout(() => go(index + 1), AUTO_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, paused, reduced, count, autoplay]);

  if (!count) return null;

  return (
    <section
      className={cn("relative h-svh min-h-[560px] w-full overflow-hidden bg-panel", className)}
      aria-roledescription="carousel"
      onPointerDown={(e) => {
        startX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        const from = startX.current;
        startX.current = null;
        if (from == null || count < 2) return;
        const dx = e.clientX - from;
        if (Math.abs(dx) > SWIPE_PX) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      {slides.map((slide, i) => (
        <StageLayer key={slide.title} slide={slide} active={i === index} />
      ))}

      {showArrows && count > 1 ? (
        <div className="absolute inset-x-0 bottom-[clamp(1.25rem,3vh,2rem)] z-30 flex items-center justify-center gap-6">
          <button
            type="button"
            aria-label="Previous"
            onClick={() => go(index - 1)}
            className="label flex items-center gap-2 text-paper transition-opacity hover:opacity-60"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-3.5 w-3.5">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Previous
          </button>
          <span aria-hidden className="label text-paper/40">
            {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <button
            type="button"
            aria-label="Next"
            onClick={() => go(index + 1)}
            className="label flex items-center gap-2 text-paper transition-opacity hover:opacity-60"
          >
            Next
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-3.5 w-3.5">
              <polyline points="9 6 15 12 9 18" />
            </svg>
          </button>
        </div>
      ) : null}

      {showDots && !showArrows && count > 1 ? (
        <div className="absolute bottom-[clamp(1.25rem,3vh,2rem)] left-1/2 z-30 flex -translate-x-1/2 items-center gap-3">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === index}
              onClick={() => go(i)}
              className="group relative h-4 py-1.5"
            >
              <span
                className={cn(
                  "block h-px transition-all duration-500",
                  i === index ? "w-10 bg-paper" : "w-6 bg-paper/40",
                )}
              />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function StageLayer({ slide, active }: { slide: Slide; active: boolean }) {
  return (
    <div
      aria-hidden={!active}
      className={cn(
        "absolute inset-0 transition-opacity duration-[900ms] ease-out",
        active ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0",
      )}
    >
      {slide.video ? (
        <StageVideo src={slide.video} poster={slide.poster} active={active} />
      ) : slide.image ? (
        <>
          <Image
            src={slide.image}
            alt=""
            fill
            priority={active}
            sizes="100vw"
            className={cn(
              "object-cover",
              slide.imageMobile ? "hidden md:block" : undefined,
            )}
          />
          {slide.imageMobile ? (
            <Image
              src={slide.imageMobile}
              alt=""
              fill
              priority={active}
              sizes="100vw"
              className="object-cover md:hidden"
            />
          ) : null}
        </>
      ) : null}

      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"
      />

      <div className="relative z-10 flex h-full w-full flex-col justify-end px-[clamp(1.5rem,5vw,4rem)] pb-[clamp(2.5rem,8vh,4.5rem)]">
        <h2 className="max-w-[22ch] font-serif text-[clamp(1.5rem,2.6vw,2.25rem)] font-light leading-[1.05] tracking-[-0.01em] text-paper">
          {slide.title}
        </h2>
        <p className="mt-3 max-w-[38ch] font-body text-[0.9rem] font-light leading-relaxed text-paper/85">
          {slide.blurb}
        </p>

        <div className="mt-6">
          <Link
            href={slide.href}
            className="btn"
          >
            {slide.cta ?? "Shop Here"}
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Lazy-loaded slide film — src attaches only once reached, plays only while active. */
function StageVideo({
  src,
  poster,
  active,
}: {
  src: string;
  poster?: string;
  active: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [reduced, setReduced] = useState(false);

  // Latches true the first time the slide becomes active, and stays true.
  // Set conditionally during render (React's documented pattern for
  // "adjusting state when a prop changes") rather than in an effect, so
  // there is no extra render pass just to react to `active` flipping.
  const [armed, setArmed] = useState(active);
  const [prevActive, setPrevActive] = useState(active);
  if (active !== prevActive) {
    setPrevActive(active);
    if (active) setArmed(true);
  }

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (active && !reduced) el.play().catch(() => {});
    else el.pause();
  }, [active, reduced, armed]);

  return (
    <video
      ref={ref}
      src={armed && !reduced ? src : undefined}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
