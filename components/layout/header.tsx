"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useCart } from "@/components/commerce/cart-provider";
import { MenuToggle, MobileMenu } from "@/components/layout/mobile-menu";
import { RegionMenu } from "@/components/layout/region-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Wordmark } from "@/components/layout/wordmark";
import type { MenuItem } from "@/lib/shopify/types";
import { cn } from "@/lib/utils";

/**
 * Fallback navigation, used until a dedicated `header` menu exists in
 * Shopify (Online Store → Navigation). The header is dashboard-driven:
 * the layout fetches getMenu("header") and passes it in; this structure
 * only renders when that menu is absent or empty, so the front of the
 * site reads correctly on day one and becomes client-editable the moment
 * the admin menu is created. It mirrors the intended design exactly —
 * New Arrivals, and a single "Women" dropdown over the store's cuts.
 *
 * Handles match the collections built in the new store, so the fallback
 * and the Shopify menu agree. Edit the menu in the admin, not this list.
 */
const FALLBACK_NAV: MenuItem[] = [
  { id: "new", title: "New Arrivals", href: "/collections/new-arrivals", items: [] },
  {
    id: "women",
    title: "Women",
    href: "/collections/women",
    items: [
      { id: "w-leh", title: "Lehengas", href: "/collections/lehengas", items: [] },
      { id: "w-sha", title: "Sharara / Palazzo Set", href: "/collections/shararas", items: [] },
      { id: "w-gow", title: "Gowns", href: "/collections/gowns", items: [] },
      { id: "w-sar", title: "Saree", href: "/collections/sarees", items: [] },
    ],
  },
  { id: "best", title: "Bestsellers", href: "/collections/bestsellers", items: [] },
  { id: "rts", title: "Ready To Ship", href: "/collections/ready-to-ship", items: [] },
  { id: "luxe", title: "Luxury Pret", href: "/collections/luxury-pret", items: [] },
];

/**
 * Brand/content links that sit on the RIGHT, beside the icon cluster,
 * rather than in the left product nav (client's placement). Code-defined,
 * not Shopify-driven — they point at site pages, not collections. Founder's
 * Story is the "Our Story" page (/discover); Client Love scrolls to the
 * home testimonials section (id="client-love").
 */
const RIGHT_LINKS: MenuItem[] = [
  { id: "r-story", title: "Founder's Story", href: "/discover", items: [] },
  { id: "r-love", title: "Client Love", href: "/#client-love", items: [] },
];

/**
 * Header — nav-left / logo-centre / icons-right on desktop, wordmark-left
 * / hamburger-right on anything narrower than xl.
 *
 * The bar is SOLID on every route, including the homepage, from the first
 * paint. It used to float transparent over the hero video with white
 * marks, which read as "no navbar" for as long as the viewer sat at the
 * top of a pale frame. The only thing that takes it off screen now is
 * scrolling *down*; scrolling back up brings it straight in.
 */
export function Header({ menu }: { menu?: MenuItem[] | null }) {
  // Shopify's `header` menu when it exists, the design fallback otherwise.
  const nav = menu?.length ? menu : FALLBACK_NAV;
  const pathname = usePathname();
  const { cart, setOpen } = useCart();

  // The homepage hero runs full-bleed up behind the bar, so it gets no
  // spacer; every other route is pushed down under the fixed element.
  const overlay = pathname === "/";
  const [openId, setOpenId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  /* Hide on the way down, reveal on the way up. The threshold keeps the
     bar put through the first screenful, and the direction is read off a
     ref rather than state so the listener never re-subscribes. Lenis
     drives native scroll, so a plain scroll listener is enough. */
  const lastY = useRef(0);
  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY.current;
      // Ignore sub-pixel jitter and rubber-band overscroll.
      if (Math.abs(dy) > 4) {
        setHidden(dy > 0 && y > 140);
        lastY.current = y;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Close the drawer when the desktop nav takes over, or the page would
     keep a panel open that no longer has a trigger. The drawer starts
     closed, so only the crossing matters — no initial sync. */
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const sync = () => {
      if (mq.matches) setMenuOpen(false);
    };
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* A dropdown or drawer left open across a navigation would hang over
     the new page. Adjusting during render rather than in an effect: this
     is the sanctioned way to reset state when a prop changes. */
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenId(null);
    setMenuOpen(false);
  }

  const count = cart?.totalQuantity ?? 0;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 h-header border-b border-rule bg-paper text-ink",
          "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          hidden ? "-translate-y-full" : "translate-y-0",
          // Above the drawer while it is open, so the hamburger that
          // folds into a cross stays on top of the panel and live.
          menuOpen ? "z-[2600]" : "z-[1000]",
        )}
        onMouseLeave={() => setOpenId(null)}
      >
        <div className="gutter relative flex h-full items-center">
          <nav className="hidden h-full items-center gap-[clamp(0.6rem,1.1vw,1rem)] xl:flex">
            {nav.map((item) => (
              <NavItem
                key={item.id}
                item={item}
                open={openId === item.id}
                onOpen={() => setOpenId(item.items.length ? item.id : null)}
              />
            ))}
          </nav>

          {/* Centred at xl so the nav's width can never shove it
              off-centre; below that it anchors to the left edge, opposite
              the menu trigger — the phone layout the client asked for. */}
          <Link
            href="/"
            className="flex items-center xl:absolute xl:left-1/2 xl:top-1/2 xl:-translate-x-1/2 xl:-translate-y-1/2"
            aria-label="Shahmeen Husain — home"
          >
            <Wordmark className="h-[15px] w-[132px] sm:h-[17px] sm:w-[150px]" />
          </Link>

          <div className="ml-auto flex items-center gap-4 sm:gap-5">
            <div className="mr-1 hidden items-center gap-[clamp(0.6rem,1.1vw,1rem)] xl:flex">
              {RIGHT_LINKS.map((link) => (
                <Link key={link.id} href={link.href} className="nav-link text-current">
                  {link.title}
                </Link>
              ))}
            </div>

            {/* Region and theme crowd the centred wordmark on a phone, where
                the bar has room for the cart and the menu trigger and little
                else. Below sm they drop off the bar and reappear inside the
                mobile menu; sm and up has the width to carry them here. */}
            <div className="hidden sm:block">
              <RegionMenu />
            </div>
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            <button
              type="button"
              aria-label="Search"
              className="hidden text-current transition-opacity hover:opacity-60 xl:block"
            >
              <IconSearch />
            </button>

            <Link
              href="/account"
              aria-label="Account"
              className="hidden text-current transition-opacity hover:opacity-60 xl:block"
            >
              <IconUser />
            </Link>

            <button
              type="button"
              aria-label="Cart"
              onClick={() => setOpen(true)}
              className="relative text-current transition-opacity hover:opacity-60"
            >
              <IconBag />
              {count > 0 ? (
                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-current px-1 font-body text-[10px] font-medium tabular-nums">
                  <span className="text-paper">{count}</span>
                </span>
              ) : null}
            </button>

            <MenuToggle
              open={menuOpen}
              onClick={() => {
                // A bar that had slid away would take the cross with it.
                setHidden(false);
                setMenuOpen((o) => !o);
              }}
              className="xl:hidden"
            />
          </div>
        </div>
      </header>

      {/* Everything reachable on a phone: left product nav plus the
          right-hand brand links, which are desktop-only up on the bar. */}
      <MobileMenu
        items={[...nav, ...RIGHT_LINKS]}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      {/* Off the hero the header is fixed and out of flow, so a spacer
          holds the page down under it. The homepage wants the hero to run
          up behind the transparent bar, so it gets none. */}
      {overlay ? null : <div className="h-header" aria-hidden />}
    </>
  );
}

function NavItem({
  item,
  open,
  onOpen,
}: {
  item: MenuItem;
  open: boolean;
  onOpen: () => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const hasChildren = item.items.length > 0;

  return (
    <div
      ref={wrap}
      className="flex h-full items-center"
      onMouseEnter={onOpen}
      onFocus={onOpen}
    >
      <div className="relative flex h-full items-center">
        <Link
          href={item.href}
          aria-expanded={hasChildren ? open : undefined}
          data-active={hasChildren && open ? "true" : undefined}
          className="nav-link text-current"
        >
          {item.title}
        </Link>

        {hasChildren ? (
          <div
            className={cn(
              "absolute left-1/2 top-full min-w-[16rem] -translate-x-1/2 border border-rule bg-paper py-3 shadow-[0_18px_40px_rgba(0,0,0,0.10)] transition-all duration-300",
              open
                ? "pointer-events-auto translate-y-0 opacity-100"
                : "pointer-events-none -translate-y-1 opacity-0",
            )}
          >
            {item.items.map((child) => (
              <Link
                key={child.id}
                href={child.href}
                className="block whitespace-nowrap px-6 py-2.5 font-body text-[0.72rem] uppercase tracking-[0.14em] text-ink-soft transition-colors hover:text-ink"
              >
                {child.title}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---- icons -------------------------------------------------------- */

const ICON = "h-[18px] w-[18px]";

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={ICON}>
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={ICON}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

function IconBag() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={ICON}>
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}
