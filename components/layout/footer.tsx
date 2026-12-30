"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

import { BRAND, whatsappUrl } from "@/lib/brand";
import { HAIRLINE } from "@/components/ui/icons";

/* Policy and brand-info routes don't exist yet (see AGENTS.md "Not wired
   up") — these point at /contact as a holding page until dedicated
   policy/FAQ/stores pages are built. Swap the hrefs in one place here
   once those routes exist. */
const POLICIES = [
  { label: "Privacy Policy", href: "/contact" },
  { label: "Shipping Policy", href: "/contact" },
  { label: "Return & Exchange", href: "/contact" },
  { label: "Terms & Conditions", href: "/contact" },
];

const BRAND_LINKS = [
  { label: "FAQ's", href: "/contact" },
  { label: "Our Story", href: "/discover" },
  { label: "Contact Us", href: "/contact" },
  { label: "Our Stores", href: "/contact" },
];

const SOCIAL = [
  { label: "Instagram", href: BRAND.instagram },
  { label: "WhatsApp", href: whatsappUrl() },
  { label: "Facebook", href: BRAND.facebook },
];

/**
 * Four-zone footer matching the reference: brand blurb, two link columns,
 * socials + newsletter, copyright. Appended at the end of the page — not
 * pinned/reveal-behind like the previous design.
 */
export function Footer() {
  return (
    <footer className="border-t border-rule bg-paper text-ink">
      <div className="gutter grid grid-cols-1 gap-10 py-[clamp(2.5rem,5vw,4.5rem)] md:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Link href="/" className="label text-ink">
            Shahmeen Husain
          </Link>
          <p className="copy mt-4 max-w-[38ch] text-ink-soft">
            Shahmeen Husain&rsquo;s ensembles are a quiet study in
            embroidery, drape and restraint &mdash; hand-worked couture for
            the modern trousseau.
          </p>

          {/* The footer named the house but never said where it is or how
              to reach it, so the address lived only on the contact page.
              All three strings come from lib/brand.ts — the atelier read
              "Lucknow" in six files once, and it is in Hyderabad. */}
          <ul className="mt-6 flex flex-col gap-3">
            <li className="copy flex items-start gap-3 text-ink-soft">
              <MapPin
                aria-hidden
                strokeWidth={HAIRLINE}
                className="mt-[3px] h-[15px] w-[15px] shrink-0 text-ink-mute"
              />
              <address className="not-italic">
                {BRAND.address.lines.join(", ")}
              </address>
            </li>
            <li className="copy flex items-center gap-3 text-ink-soft">
              <Phone
                aria-hidden
                strokeWidth={HAIRLINE}
                className="h-[15px] w-[15px] shrink-0 text-ink-mute"
              />
              <a
                href={`tel:+${BRAND.phoneE164}`}
                className="transition-colors hover:text-ink"
              >
                {BRAND.phoneDisplay}
              </a>
            </li>
            <li className="copy flex items-center gap-3 text-ink-soft">
              <Mail
                aria-hidden
                strokeWidth={HAIRLINE}
                className="h-[15px] w-[15px] shrink-0 text-ink-mute"
              />
              <a
                href={`mailto:${BRAND.email}`}
                className="break-all transition-colors hover:text-ink"
              >
                {BRAND.email}
              </a>
            </li>
          </ul>
        </div>

        <FooterColumn title="Policies" links={POLICIES} />
        <FooterColumn title="The Brand" links={BRAND_LINKS} />

        <div className="flex flex-col gap-6">
          <div>
            <p className="label mb-3 text-ink-mute">Follow</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {SOCIAL.map((item, i) => (
                <span key={item.label} className="flex items-center gap-3">
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener"
                    className="label text-ink transition-opacity hover:opacity-60"
                  >
                    {item.label}
                  </a>
                  {i < SOCIAL.length - 1 ? (
                    <span aria-hidden className="label text-ink-mute">
                      /
                    </span>
                  ) : null}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="label mb-3 text-ink-mute">Subscribe to Our Newsletter</p>
            <p className="copy mb-3 text-ink-soft">
              Early access to new launches and private previews.
            </p>
            {/* Cosmetic — not wired to a backend, per AGENTS.md. */}
            <form className="flex border border-rule" onSubmit={(e) => e.preventDefault()}>
              <input
                type="email"
                placeholder="Your Email"
                className="copy min-w-0 flex-1 bg-transparent px-3 py-2.5 text-ink placeholder:text-ink-mute focus:outline-none"
              />
              <button
                type="submit"
                className="label shrink-0 bg-ink px-4 text-paper transition-opacity hover:opacity-80"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="gutter border-t border-rule py-5">
        <p className="label text-ink-mute">
          &copy; {new Date().getFullYear()} Shahmeen Husain.
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div>
      <p className="label mb-3 text-ink-mute">{title}</p>
      <ul className="flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="label text-ink transition-opacity hover:opacity-60"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
