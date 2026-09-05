"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/* Region → default currency. Cosmetic for now: there is no multi-region
   Shopify context wired up yet (see AGENTS.md — search, newsletter and
   friends are all front-of-house only until a backend lands), but the
   control is real UI so the storefront reads complete and the wiring has
   a home to drop into. Selecting a region moves the currency with it. */
const REGIONS: { code: string; label: string; currency: string }[] = [
  { code: "IN", label: "India", currency: "INR" },
  { code: "US", label: "United States", currency: "USD" },
  { code: "GB", label: "United Kingdom", currency: "GBP" },
  { code: "AE", label: "United Arab Emirates", currency: "AED" },
  { code: "EU", label: "Europe", currency: "EUR" },
];

const CURRENCIES = ["INR", "USD", "GBP", "AED", "EUR"];

export function RegionMenu() {
  const [open, setOpen] = useState(false);
  const [region, setRegion] = useState(REGIONS[0]);
  const [currency, setCurrency] = useState(REGIONS[0].currency);
  const wrap = useRef<HTMLDivElement>(null);

  // Close on click-away and on Escape — a popover that only closes by
  // re-clicking the trigger feels stuck.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pickRegion = (code: string) => {
    const next = REGIONS.find((r) => r.code === code) ?? REGIONS[0];
    setRegion(next);
    setCurrency(next.currency);
  };

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-label="Region and currency"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-current transition-opacity hover:opacity-60"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-[18px] w-[18px]">
          <circle cx="12" cy="12" r="9" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <path d="M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z" />
        </svg>
        <span className="hidden font-body text-[0.68rem] tracking-[0.12em] xl:inline">
          {region.code} / {currency}
        </span>
      </button>

      <div
        className={cn(
          "absolute right-0 top-[calc(100%+1rem)] w-64 border border-rule bg-paper p-5 text-ink shadow-[0_18px_40px_rgba(0,0,0,0.12)] transition-all duration-200",
          open
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-1 opacity-0",
        )}
      >
        <p className="label mb-4 text-ink">Shipping to</p>

        <label className="mb-4 block">
          <span className="eyebrow mb-1.5 block">Region</span>
          <select
            value={region.code}
            onChange={(e) => pickRegion(e.target.value)}
            className="w-full border border-rule bg-paper px-3 py-2 font-body text-[0.8rem] text-ink focus:border-ink focus:outline-none"
          >
            {REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="eyebrow mb-1.5 block">Currency</span>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full border border-rule bg-paper px-3 py-2 font-body text-[0.8rem] text-ink focus:border-ink focus:outline-none"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
