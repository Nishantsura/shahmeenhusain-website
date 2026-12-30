import { cn } from "@/lib/utils";

/**
 * The house wordmark, painted rather than drawn.
 *
 * The Shopify asset is flat black on transparent, so masking it and
 * filling with `currentColor` lets one file serve any ground — an <img>
 * would be locked to black and would need a second export the moment the
 * bar (or the preloader) changes colour.
 *
 * Shared on purpose: the header and the intro veil must show the SAME
 * mark. The veil used to set the name in type, which read as a second,
 * wrong logo for the half-second it was on screen.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <>
      <span
        aria-hidden
        className={cn("block bg-current", className)}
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
