"use client";

import { useEffect, useState } from "react";

/* How long the mark is held before the sheet lifts. Kept short — a
   preloader, not a gate. */
const HOLD_MS = 1400;
/* Sheet slide-up; must match the CSS duration on the container. */
const EXIT_MS = 700;

/**
 * Intro veil — the wordmark fades in on a plain paper ground, holds
 * briefly, then the sheet lifts to uncover the store. No ornament: the
 * previous version traced a Mughal arch and mukaish medallion here,
 * which is exactly the visual language the rebuild moved away from.
 * Plays on every load; auto-dismisses.
 */
export function Preloader() {
  const [entered, setEntered] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    document.body.classList.add("no-scroll");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const raf = requestAnimationFrame(() => setEntered(true));

    const hold = reduce ? 200 : HOLD_MS;
    const lift = window.setTimeout(() => setLeaving(true), hold);
    const clear = window.setTimeout(() => {
      document.body.classList.remove("no-scroll");
      setGone(true);
    }, hold + EXIT_MS);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(lift);
      window.clearTimeout(clear);
      document.body.classList.remove("no-scroll");
    };
  }, []);

  if (gone) return null;

  return (
    <div
      data-preloader
      aria-hidden
      className={`fixed inset-0 z-[4000] flex items-center justify-center bg-paper transition-transform duration-700 ease-[cubic-bezier(0.83,0,0.17,1)] ${
        leaving ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <h1
        className="font-serif text-[clamp(1.5rem,4vw,2.25rem)] font-normal leading-none text-ink"
        style={{
          opacity: entered ? 1 : 0,
          letterSpacing: entered ? "0.06em" : "0.3em",
          transition:
            "opacity 800ms ease, letter-spacing 1000ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        Shahmeen Husain
      </h1>
    </div>
  );
}
