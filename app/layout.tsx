import type { Metadata } from "next";
import { Raleway } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

import { CartProvider } from "@/components/commerce/cart-provider";
import { CartSheet } from "@/components/commerce/cart-sheet";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { getMenu } from "@/lib/shopify";
import { Preloader } from "@/components/motion/preloader";
import { SmoothScroll } from "@/components/motion/smooth-scroll";

/* Two faces. See the design-system block at the top of globals.css.

   Carla Sans is the display face (headings, hero statements) — supplied
   as .ttf files (not a Google/next-of-the-shelf font), self-hosted via
   next/font/local from public/fonts/carla-sans/. Four weights: Light for
   the largest cuts, Regular for section headlines, Semibold/Bold where a
   title needs more body.

   Raleway carries every other word on the site (nav, body, labels,
   buttons) and *is* on Google Fonts, so it's self-hosted via next/font
   like the rest of the app. */
const carlaSans = localFont({
  variable: "--font-carla",
  display: "swap",
  src: [
    { path: "../public/fonts/carla-sans/CarlaSans-Light.ttf", weight: "300", style: "normal" },
    { path: "../public/fonts/carla-sans/CarlaSans-Regular.ttf", weight: "400", style: "normal" },
    { path: "../public/fonts/carla-sans/CarlaSans-Semibold.ttf", weight: "600", style: "normal" },
    { path: "../public/fonts/carla-sans/CarlaSans-Bold.ttf", weight: "700", style: "normal" },
  ],
});

const raleway = Raleway({
  variable: "--font-raleway",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://shahmeenhusain.com"),
  title: {
    default: "Shahmeen Husain — Luxury Ethnic Wear",
    template: "%s — Shahmeen Husain",
  },
  description:
    "Handcrafted lehengas, sarees, gowns and occasion couture. Hand embroidery, made to order, delivered worldwide.",
  openGraph: {
    type: "website",
    siteName: "Shahmeen Husain",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  /* The navbar is driven by a dedicated Shopify menu (handle "header"),
     editable at Online Store → Navigation, so the client can reshape the
     bar without a deploy. Until that menu exists this resolves to null and
     the Header renders its design fallback. Cached fetch — not a cookie
     read — so it doesn't opt routes out of static rendering. */
  const menu = await getMenu("header");

  return (
    <html
      lang="en"
      className={`${carlaSans.variable} ${raleway.variable} h-full`}
      /* The pre-paint theme script sets `dark` on <html> before hydration,
         so the client class list intentionally differs from the server's —
         scope the mismatch warning to this element (the next-themes pattern). */
      suppressHydrationWarning
    >
      <head>
        {/* Apply the saved light/dark choice before first paint so the
            header's theme toggle never flashes the wrong theme on reload.
            Runs ahead of hydration; ThemeToggle reads back off <html>. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}",
          }}
        />
        {/* Reveal animations start from a hidden/clipped state, which is
            emitted during SSR. Without JS they would never play, leaving
            text permanently invisible — so un-hide everything up front. */}
        <noscript>
          <style>{`[data-reveal-word]{transform:none!important;opacity:1!important}
[data-preloader]{display:none!important}`}</style>
        </noscript>
      </head>
      <body className="min-h-full">
        <CartProvider>
          <SmoothScroll>
            <Preloader />
            <Header menu={menu} />
            <main className="bg-paper">{children}</main>
            <Footer />

            <CartSheet />
            <WhatsAppButton />
          </SmoothScroll>
        </CartProvider>
      </body>
    </html>
  );
}
