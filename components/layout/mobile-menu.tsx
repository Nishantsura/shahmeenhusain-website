"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { RegionMenu } from "@/components/layout/region-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { HAIRLINE, navIcon } from "@/components/ui/icons";
import type { MenuItem } from "@/lib/shopify/types";
import { cn } from "@/lib/utils";

/** Panel slide; the links stagger in behind it. */
const SLIDE_MS = 620;
/* Expo-out. Fast off the mark, long settle — the drawer arrives rather
   than snaps, which is what the shadcn sheet's 10px nudge never did. */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * The hamburger, which IS the close button.
 *
 * It lives on the bar and stays there while the drawer is open (the
 * header is raised above the panel for exactly this reason), so the
 * three rules can fold into a cross in place instead of the user
 * hunting for a separate X in the corner of the sheet.
 */
export function MenuToggle({
  open,
  onClick,
  className,
}: {
  open: boolean;
  onClick: () => void;
  className?: string;
}) {
  const bar =
    "absolute left-0 block h-px w-6 bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]";

  return (
    <button
      type="button"
      aria-label={open ? "Close menu" : "Menu"}
      aria-expanded={open}
      onClick={onClick}
      className={cn("relative h-4 w-6 text-current", className)}
    >
      <span
        className={bar}
        style={{
          top: "50%",
          transform: open
            ? "translateY(-0.5px) rotate(45deg)"
            : "translateY(-5.5px) rotate(0deg)",
        }}
      />
      <span
        className={cn(bar, "transition-opacity duration-300")}
        style={{
          top: "50%",
          transform: "translateY(-0.5px)",
          opacity: open ? 0 : 1,
        }}
      />
      <span
        className={bar}
        style={{
          top: "50%",
          transform: open
            ? "translateY(-0.5px) rotate(-45deg)"
            : "translateY(4.5px) rotate(0deg)",
        }}
      />
    </button>
  );
}

/**
 * The drawer itself — hand-rolled rather than the shadcn Sheet.
 *
 * The Sheet's stock animation is a 10px nudge plus a fade, which reads as
 * a pop on a full-height panel; and its portal sits ABOVE the header, so
 * the trigger it covers can't morph into a cross. This renders the panel
 * under a raised header, slides the full width of the panel on one long
 * expo curve, and staggers the links in behind it.
 *
 * Open state is owned by the Header so the bar can lift above the panel
 * and keep the toggle live.
 */
export function MobileMenu({
  items,
  open,
  onClose,
}: {
  items: MenuItem[];
  open: boolean;
  onClose: () => void;
}) {
  /* Which section is expanded. One at a time — the full tree unrolled is
     sixteen links, which is a scroll rather than a menu on a phone. */
  const [expanded, setExpanded] = useState<string | null>(null);

  /* The panel is portalled to <body>, which does not exist during SSR.
     Subscribing to a store that is false on the server and true on the
     client gives the mount flag without a setState in an effect. */
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  // Escape closes, and the page behind must not scroll under the panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("no-scroll");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
    };
  }, [open, onClose]);

  // Collapse the open section once the panel has left, not while it is
  // still on screen — the tree must not visibly reset mid-slide.
  useEffect(() => {
    if (open) return;
    const t = window.setTimeout(() => setExpanded(null), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-[2500] bg-black/35 transition-opacity duration-500 supports-backdrop-filter:backdrop-blur-[2px] xl:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        aria-hidden={!open}
        className={cn(
          "fixed inset-y-0 right-0 z-[2550] flex w-[min(88vw,24rem)] flex-col border-l border-rule bg-paper xl:hidden",
          !open && "pointer-events-none",
        )}
        style={{
          transform: open ? "translateX(0)" : "translateX(100%)",
          transition: `transform ${SLIDE_MS}ms ${EASE}`,
        }}
      >
        {/* The bar is raised above this panel so the toggle can fold into
            a cross in place; this clears the height it covers. */}
        <div className="h-header shrink-0" aria-hidden />

        <nav className="flex flex-1 flex-col overflow-y-auto px-6 pt-2">
          {items.map((item, i) => {
            /* The mark is derived from the link, not the position — the
               drawer renders the client's Shopify menu, which they can
               rename and reorder at will. See components/ui/icons.tsx. */
            const Icon = navIcon(item);
            return (
            <div
              key={item.id}
              style={{
                opacity: open ? 1 : 0,
                transform: open ? "translateX(0)" : "translateX(22px)",
                transition: `opacity 420ms ease ${open ? 140 + i * 55 : 0}ms, transform 520ms ${EASE} ${
                  open ? 140 + i * 55 : 0
                }ms`,
              }}
            >
              {item.items.length ? (
                <div className="border-b border-rule">
                  <button
                    type="button"
                    tabIndex={open ? 0 : -1}
                    onClick={() =>
                      setExpanded((e) => (e === item.id ? null : item.id))
                    }
                    aria-expanded={expanded === item.id}
                    className="flex w-full items-center gap-3.5 py-4 text-left font-serif text-2xl text-ink transition-opacity hover:opacity-60"
                  >
                    <Icon
                      aria-hidden
                      strokeWidth={HAIRLINE}
                      className="h-[18px] w-[18px] shrink-0 text-ink-mute"
                    />
                    {item.title}
                    <span
                      aria-hidden
                      className={cn(
                        "ml-auto text-ink transition-transform duration-300",
                        expanded === item.id ? "rotate-45" : "rotate-0",
                      )}
                    >
                      +
                    </span>
                  </button>

                  <div
                    className={cn(
                      "grid transition-[grid-template-rows] duration-300 ease-out",
                      expanded === item.id ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    {/* The row track animates; the child must be able to
                        collapse to nothing, hence the overflow clip. */}
                    <div className="overflow-hidden">
                      {/* Indented to sit under the parent's label rather
                          than its icon, so the column of marks reads as
                          one list. */}
                      <div className="flex flex-col pb-3 pl-[1.9rem]">
                        {item.items.map((child) => {
                          const ChildIcon = navIcon(child);
                          return (
                            <Link
                              key={child.id}
                              href={child.href}
                              onClick={onClose}
                              tabIndex={open && expanded === item.id ? 0 : -1}
                              className="label flex items-center gap-3 py-2.5 font-light text-ink-soft transition-colors hover:text-ink"
                            >
                              <ChildIcon
                                aria-hidden
                                strokeWidth={HAIRLINE}
                                className="h-3.5 w-3.5 shrink-0 text-ink-mute"
                              />
                              {child.title}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  href={item.href}
                  onClick={onClose}
                  tabIndex={open ? 0 : -1}
                  className="flex items-center gap-3.5 border-b border-rule py-4 font-serif text-2xl text-ink transition-opacity hover:opacity-60"
                >
                  <Icon
                    aria-hidden
                    strokeWidth={HAIRLINE}
                    className="h-[18px] w-[18px] shrink-0 text-ink-mute"
                  />
                  {item.title}
                </Link>
              )}
            </div>
            );
          })}
        </nav>

        {/* Region and light mode live on the bar from sm up; the phone bar
            drops them to keep the wordmark clear, so they belong here. */}
        <div className="mt-auto flex items-center justify-between gap-4 border-t border-rule px-6 py-5">
          <div className="sm:hidden">
            <RegionMenu />
          </div>
          <span className="label hidden text-ink-soft sm:block">Light mode</span>
          <ThemeToggle />
        </div>
      </aside>
    </>,
    document.body,
  );
}
