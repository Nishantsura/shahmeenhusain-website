"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * Homepage hero — a single full-bleed film, not a slideshow.
 *
 * The two-photo carousel that used to live here is gone at the client's
 * request: one looping video runs edge to edge, the header floats over it
 * (see Header's overlay mode), and a small text block sits bottom-left in
 * the reference's quiet register — a modest display title, a one-line
 * tagline, and a hairline-outlined "Shop Here" rather than a filled slab.
 *
 * The film autoplays muted/looped (the only way a browser will start it
 * without a gesture) and holds on its poster for anyone who has asked for
 * reduced motion.
 */
export function Hero({
  title,
  blurb,
  href,
  cta = "Shop Here",
  src = "/hero.mp4",
  poster = "/hero-poster.jpg",
}: {
  title: string;
  blurb: string;
  href: string;
  cta?: string;
  src?: string;
  poster?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [reduced, setReduced] = useState(false);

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
    if (reduced) el.pause();
    else el.play().catch(() => {});
  }, [reduced]);

  return (
    <section className="relative h-svh min-h-[560px] w-full overflow-hidden bg-panel">
      <video
        ref={ref}
        src={reduced ? undefined : src}
        poster={poster}
        muted
        loop
        playsInline
        autoPlay
        preload="metadata"
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Scrim: dark at the foot where the text sits, clear up top so the
          film reads. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/10"
      />

      <div className="relative z-10 flex h-full w-full flex-col justify-end px-[clamp(1.5rem,5vw,4rem)] pb-[clamp(2.5rem,8vh,4.5rem)] text-white">
        <h1 className="font-serif text-[clamp(1.5rem,2.6vw,2.25rem)] font-light leading-[1.05] tracking-[-0.01em]">
          {title}
        </h1>
        <p className="mt-3 max-w-[38ch] font-body text-[0.9rem] font-light leading-relaxed text-white/85">
          {blurb}
        </p>

        <div className="mt-6">
          <Link href={href} className="hero-btn inline-flex items-center text-white">
            {cta}
          </Link>
        </div>
      </div>
    </section>
  );
}
