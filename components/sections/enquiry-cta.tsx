import Image from "next/image";
import Link from "next/link";

/**
 * Closing appointment CTA — the reference's "Book an Appointment" banner:
 * a full-bleed atelier photograph with the copy anchored bottom-left over
 * a dark gradient, a primary action and a quiet outlined secondary link.
 * No form here — the reference doesn't put one in this slot, and the real
 * (cosmetic, per AGENTS.md) enquiry form already lives on /contact, so
 * this isn't a lost capability, just not a duplicate.
 */
export function EnquiryCta() {
  return (
    <section className="relative flex min-h-[82vh] items-end overflow-hidden">
      <Image
        src="/showreel-poster.jpg"
        alt=""
        fill
        sizes="100vw"
        className="object-cover object-center"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/70 via-black/30 to-transparent"
      />

      <div className="container-edge relative z-10 w-full pb-(--space-section) pt-(--space-section)">
        <div className="flex max-w-[44ch] flex-col items-start gap-5 text-paper">
          <p className="eyebrow text-paper/70">Where every detail begins with you</p>
          <h2 className="statement statement-tight">Book an Appointment</h2>
          <p className="copy text-paper/80">
            From bridal lehengas to festive couture, discover your ensemble in
            a space made for celebration and creativity.
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-4">
            <Link
              href="/contact"
              className="label inline-flex items-center bg-paper px-8 py-[0.9rem] text-ink transition-opacity hover:opacity-80"
            >
              Book
            </Link>
            <Link
              href="/contact"
              className="label inline-flex items-center border border-paper/70 px-8 py-[0.9rem] text-paper transition-colors hover:bg-paper hover:text-ink"
            >
              Visit Us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
