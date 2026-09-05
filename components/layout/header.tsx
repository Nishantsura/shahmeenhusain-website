"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useCart } from "@/components/commerce/cart-provider";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { RegionMenu } from "@/components/layout/region-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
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
 * Handles verified against the live store. "Gowns" points at `dresses`
 * because the store has no Gowns collection yet; give it its own
 * collection later and update this href (or just the Shopify menu).
 */
const FALLBACK_NAV: MenuItem[] = [
  { id: "new", title: "New Arrivals", href: "/collections/new-arrival", items: [] },
  {
    id: "women",
    title: "Women",
    href: "/collections/women",
    items: [
      { id: "w-leh", title: "Lehengas", href: "/collections/lehengas", items: [] },
      { id: "w-sha", title: "Sharara / Palazzo Set", href: "/collections/shararas", items: [] },
      { id: "w-gow", title: "Gowns", href: "/collections/dresses", items: [] },
      { id: "w-sar", title: "Saree", href: "/collections/sarees", items: [] },
    ],
  },
  // `bestsellers` has no collection in the store yet — see
  // SHOPIFY-DASHBOARD-TASKS.md; create it and this href resolves.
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
 * Header, laid out nav-left / logo-center / icons-right.
 *
 * On the homepage it floats *over* the full-bleed video hero: transparent
 * with white marks by default, resolving to a solid white bar the moment
 * the pointer enters it or the page scrolls off the hero — the reference's
 * exact behaviour. Every other route has no hero to sit over, so the bar
 * is solid from the first paint and a spacer holds the layout down under
 * the fixed element.
 */
export function Header({ menu }: { menu?: MenuItem[] | null }) {
  // Shopify's `header` menu when it exists, the design fallback otherwise.
  const nav = menu?.length ? menu : FALLBACK_NAV;
  const pathname = usePathname();
  const { cart, setOpen } = useCart();

  const overlay = pathname === "/";
  const [hovered, setHovered] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  // Off the hero, the transparent bar has to become solid or its white
  // marks vanish against the page. Cheap scroll flag, threshold well
  // inside the hero so the swap never flickers at rest.
  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  /* A dropdown left open across a navigation would hang over the new
     page. Adjusting during render rather than in an effect: this is the
     sanctioned way to reset state when a prop changes. */
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenId(null);
  }

  const solid = !overlay || hovered || scrolled;
  const count = cart?.totalQuantity ?? 0;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[1000] h-header transition-colors duration-300",
          solid
            ? "border-b border-rule bg-paper text-ink"
            : "border-b border-transparent bg-transparent text-white",
        )}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false);
          setOpenId(null);
        }}
      >
        <div className="gutter relative flex h-full items-center">
          {/* Logo absolutely centred so the nav's width can never shove it
              off-centre; nav sits left, icons are pushed right with ml-auto. */}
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

          <Link
            href="/"
            className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center"
            aria-label="Shahmeen Husain — home"
          >
            <Wordmark />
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
                  <span className={solid ? "text-paper" : "text-black"}>{count}</span>
                </span>
              ) : null}
            </button>

            {/* Everything reachable on a phone: left product nav plus the
                right-hand brand links, which are desktop-only up here. */}
            <MobileMenu items={[...nav, ...RIGHT_LINKS]} />
          </div>
        </div>
      </header>

      {/* Off the hero the header is fixed and out of flow, so a spacer
          holds the page down under it. The homepage wants the hero to run
          up behind the transparent bar, so it gets none. */}
      {overlay ? null : <div className="h-header" aria-hidden />}
    </>
  );
}

/**
 * The wordmark, painted rather than drawn.
 *
 * The Shopify asset is flat black on transparent, so masking it and
 * filling with `currentColor` lets one file serve any bar colour — an
 * <img> would be locked to black and would need a second export the
 * moment the header changes.
 */
function Wordmark() {
  return (
    <>
      <span
        aria-hidden
        className="block h-[15px] w-[132px] bg-current sm:h-[17px] sm:w-[150px]"
        style={{
          WebkitMaskImage: "url(/logo-wordmark.png)",
          maskImage: "url(/logo-wordmark.png)",
          WebkitMaskSize: "contain",
          maskSize: "contain",
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
          WebkitMaskPosition: "center",
          maskPosition: "center",
        }}
      />
      <span className="sr-only">Shahmeen Husain</span>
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
