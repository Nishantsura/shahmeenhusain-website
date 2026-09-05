"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const DISMISS_KEY = "sh-subscribe-dismissed";

/**
 * The reference's early-access sign-up — a small card that eases in at the
 * bottom-right a beat after the hero settles: a portrait on the left, the
 * pitch and an email field on the right, dismissible with an ✕.
 *
 * Cosmetic, like the footer newsletter it mirrors (see AGENTS.md — nothing
 * here posts anywhere yet). It submits to a local thank-you state and,
 * once dismissed or submitted, stays gone for the browser session so it
 * never nags a returning visitor mid-scroll.
 */
export function SubscribePopup({ image }: { image?: string }) {
  const [mounted, setMounted] = useState(false); // gates the enter transition
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_KEY)) return;
    } catch {
      /* storage blocked — just show it */
    }
    const t = window.setTimeout(() => {
      setOpen(true);
      // one frame later, flip the transition class so it animates in
      requestAnimationFrame(() => setMounted(true));
    }, 1500);
    return () => window.clearTimeout(t);
  }, []);

  const dismiss = () => {
    setMounted(false);
    window.setTimeout(() => setOpen(false), 350);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  if (!open) return null;

  return (
    <div
      className={cn(
        // Anchored bottom-right like the reference, but lifted to stack
        // above the persistent WhatsApp FAB (also bottom-right) rather than
        // fighting it for the corner.
        "fixed bottom-24 right-4 z-[900] w-[min(30rem,calc(100vw-2rem))] border border-rule bg-paper shadow-[0_24px_60px_rgba(0,0,0,0.22)] transition-all duration-[350ms] ease-out sm:right-9 md:bottom-28",
        mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
      )}
      role="dialog"
      aria-label="Newsletter sign-up"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="absolute right-2.5 top-2.5 z-10 flex h-7 w-7 items-center justify-center text-ink transition-opacity hover:opacity-60"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      <div className="flex">
        {image ? (
          <div className="relative hidden w-2/5 shrink-0 sm:block">
            <Image src={image} alt="" fill sizes="200px" className="object-cover" />
          </div>
        ) : null}

        <div className="flex-1 p-6 sm:p-7">
          {done ? (
            <div className="flex h-full min-h-[8rem] flex-col justify-center">
              <p className="statement statement-tight text-ink">Thank you.</p>
              <p className="copy mt-2 text-[0.85rem]">
                You are on the list — look out for the next drop.
              </p>
            </div>
          ) : (
            <>
              <p className="copy pr-6 text-[0.9rem] leading-relaxed text-ink">
                Sign up for early access to new couture drops, behind-the-scenes design
                stories, and personalised bridal inspiration.
              </p>

              <form
                className="mt-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  setDone(true);
                }}
              >
                <input
                  type="email"
                  required
                  placeholder="Your email"
                  aria-label="Your email"
                  className="w-full border border-rule bg-paper px-4 py-3 font-body text-[0.85rem] text-ink placeholder:text-ink-mute focus:border-ink focus:outline-none"
                />
                <button
                  type="submit"
                  className="label mt-3 w-full bg-ink py-3.5 text-paper transition-opacity hover:opacity-85"
                >
                  Subscribe
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
