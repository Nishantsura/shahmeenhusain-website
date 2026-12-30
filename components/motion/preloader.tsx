"use client";

import { useEffect, useState } from "react";

import { Wordmark } from "@/components/layout/wordmark";

/* How long the mark is held before the sheet lifts. Kept short — a
   preloader, not a gate. Long enough for the vine to reach the edges. */
const HOLD_MS = 1900;
/* Sheet slide-up; must match the CSS duration on the container. */
const EXIT_MS = 700;

/* ---- the ornament ------------------------------------------------- */

const SPOKES = 18;
const TAU = Math.PI * 2;
/* Polar → cartesian on a centre-origin viewBox. */
const pt = (r: number, t: number) =>
  [r * Math.cos(t), r * Math.sin(t)] as const;
const f = (n: number) => n.toFixed(1);

/**
 * A vine web, computed once at module scope.
 *
 * Deterministic trigonometry rather than random placement: the markup
 * has to be identical on the server and the client or React will shout
 * about it, and the figure wants to be the same every load anyway.
 *
 * Geometry is drawn on a 1000-unit square centred on the origin and
 * sliced to fill the viewport, so the stems always run off the edges
 * whatever the window shape.
 */
const ORNAMENT = Array.from({ length: SPOKES }, (_, i) => {
  const t = (i / SPOKES) * TAU - Math.PI / 2;
  // Alternate the direction of the bow so neighbouring stems curve away
  // from one another instead of marching in parallel.
  const bow = (i % 2 ? 1 : -1) * 0.1;

  const [x0, y0] = pt(110, t);
  const [c1x, c1y] = pt(330, t + bow);
  const [c2x, c2y] = pt(600, t - bow * 0.7);
  const [x1, y1] = pt(980, t + bow * 0.25);

  // Buds: tiny five-petal marks set along every third stem.
  const buds = i % 3 === 0 ? [360, 620] : [];

  return {
    stem: `M${f(x0)} ${f(y0)} C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(x1)} ${f(y1)}`,
    // Leaf pairs — a short teardrop either side of the stem.
    leaves: [240, 450, 760].map((r) => {
      const [bx, by] = pt(r, t + bow * 0.35);
      return { x: bx, y: by, rot: (t * 180) / Math.PI };
    }),
    buds: buds.map((r) => {
      const [bx, by] = pt(r, t + bow * 0.5);
      return { x: bx, y: by };
    }),
  };
});

/* The web's cross-threads: a slack curve between neighbouring stems at a
   few radii, bowing back toward the centre the way a real web hangs. */
const THREADS = [190, 380, 610, 860].flatMap((r, ring) =>
  Array.from({ length: SPOKES }, (_, i) => {
    const a = (i / SPOKES) * TAU - Math.PI / 2;
    const b = ((i + 1) / SPOKES) * TAU - Math.PI / 2;
    const [ax, ay] = pt(r, a);
    const [bx, by] = pt(r, b);
    const [mx, my] = pt(r * 0.9, (a + b) / 2);
    return {
      ring,
      d: `M${f(ax)} ${f(ay)} Q${f(mx)} ${f(my)} ${f(bx)} ${f(by)}`,
    };
  }),
);

function Ornament({ on }: { on: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="-500 -500 1000 1000"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full text-ink"
      style={{
        opacity: on ? 0.2 : 0,
        transition: "opacity 900ms ease",
      }}
    >
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        {THREADS.map((thread, i) => (
          <path
            key={`t${i}`}
            d={thread.d}
            strokeWidth={0.6}
            pathLength={1}
            style={{
              strokeDasharray: 1,
              strokeDashoffset: on ? 0 : 1,
              transition: `stroke-dashoffset 900ms cubic-bezier(0.22,1,0.36,1) ${
                260 + thread.ring * 190
              }ms`,
            }}
          />
        ))}

        {ORNAMENT.map((spoke, i) => (
          <g key={i}>
            <path
              d={spoke.stem}
              strokeWidth={0.9}
              pathLength={1}
              style={{
                strokeDasharray: 1,
                strokeDashoffset: on ? 0 : 1,
                transition: `stroke-dashoffset 1500ms cubic-bezier(0.22,1,0.36,1) ${
                  i * 22
                }ms`,
              }}
            />

            {spoke.leaves.map((leaf, j) => (
              <g
                key={`l${j}`}
                transform={`translate(${f(leaf.x)} ${f(leaf.y)}) rotate(${f(leaf.rot)})`}
                style={{
                  opacity: on ? 1 : 0,
                  transition: `opacity 600ms ease ${500 + j * 240 + i * 18}ms`,
                }}
              >
                <path d="M0 0 C6 -5 14 -4 18 0 C14 4 6 5 0 0 Z" strokeWidth={0.6} />
                <path d="M0 0 C6 5 14 4 18 0" strokeWidth={0.6} opacity={0.6} />
              </g>
            ))}

            {spoke.buds.map((bud, j) => (
              <g
                key={`b${j}`}
                transform={`translate(${f(bud.x)} ${f(bud.y)})`}
                style={{
                  opacity: on ? 1 : 0,
                  transition: `opacity 700ms ease ${760 + j * 280 + i * 16}ms`,
                }}
              >
                {Array.from({ length: 5 }, (_, k) => {
                  const [px, py] = pt(5.5, (k / 5) * TAU);
                  return (
                    <circle
                      key={k}
                      cx={f(px)}
                      cy={f(py)}
                      r={3.4}
                      strokeWidth={0.6}
                    />
                  );
                })}
                <circle r={1.1} fill="currentColor" stroke="none" />
              </g>
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}

/* ---- the veil ----------------------------------------------------- */

/**
 * Intro veil — the house wordmark (the real one, masked from the same
 * asset the header uses; this used to set the name in type, which read
 * as a second, wrong logo) on a plain paper ground, with a hairline vine
 * web growing out from behind it to the edges of the screen at a fifth
 * of full strength. Holds briefly, then the sheet lifts to uncover the
 * store. Plays on every load; auto-dismisses.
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
      className={`fixed inset-0 z-[4000] flex items-center justify-center overflow-hidden bg-paper transition-transform duration-700 ease-[cubic-bezier(0.83,0,0.17,1)] ${
        leaving ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <Ornament on={entered} />

      {/* The mark sits on its own paper disc so the web appears to grow
          out from behind it rather than across it. */}
      <div
        className="relative flex items-center justify-center text-ink"
        style={{
          opacity: entered ? 1 : 0,
          transform: entered ? "scale(1)" : "scale(0.94)",
          transition:
            "opacity 800ms ease, transform 1200ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <span
          aria-hidden
          className="absolute h-24 w-[clamp(16rem,46vw,24rem)] rounded-[50%] bg-paper blur-xl"
        />
        <Wordmark className="relative h-[22px] w-[200px] sm:h-[26px] sm:w-[240px]" />
      </div>
    </div>
  );
}
