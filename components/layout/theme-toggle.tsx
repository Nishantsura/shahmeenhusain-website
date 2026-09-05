"use client";

import { useSyncExternalStore } from "react";

/**
 * Light-mode on/off — the reference's "Light Mode" control. Off adds
 * `.dark` to <html>, which re-declares the palette source vars (see the
 * DARK MODE block in globals.css); everything else follows because every
 * component spends the theme tokens that read from them. The choice
 * persists in localStorage and is applied pre-paint by a tiny inline
 * script in the root layout, so there is no flash of the wrong theme.
 *
 * The button mirrors <html>'s class rather than holding its own copy of
 * the state: a MutationObserver is the source of truth, so the icon stays
 * correct even if the class is changed elsewhere, and there is no
 * setState-in-effect to reconcile on mount.
 */
const subscribe = (onChange: () => void) => {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");

export function ThemeToggle() {
  // getServerSnapshot returns false so SSR and the first client paint agree
  // (light); useSyncExternalStore then flips it post-hydration without a
  // mismatch warning if the viewer had dark saved.
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  const toggle = () => {
    const next = !isDark();
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* private mode / storage blocked — the toggle still works for the session */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={`Light mode: ${dark ? "Off" : "On"}`}
      className="text-current transition-opacity hover:opacity-60"
    >
      {dark ? (
        // moon — currently dark, click for light
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-[18px] w-[18px]">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      ) : (
        // sun — currently light, click for dark
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-[18px] w-[18px]">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      )}
    </button>
  );
}
