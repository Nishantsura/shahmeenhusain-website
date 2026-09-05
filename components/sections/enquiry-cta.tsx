import Link from "next/link";

/**
 * Closing appointment CTA — "Where Every Detail Begins with You" in the
 * reference: a heading, one short line, a primary action and a quiet
 * secondary link. No form here — the reference doesn't put one in this
 * slot, and the real (cosmetic, per AGENTS.md) enquiry form already
 * lives on /contact, so this isn't a lost capability, just not a
 * duplicate.
 */
export function EnquiryCta() {
  return (
    <section className="bg-panel text-paper">
      <div className="container-edge flex flex-col items-center gap-6 py-(--space-section) text-center">
        <p className="eyebrow text-paper/60">Enquiries &amp; Appointments</p>
        <h2 className="statement statement-tight max-w-[20ch]">
          Where every detail begins with you
        </h2>
        <p className="copy max-w-[46ch] text-paper/70">
          From bridal lehengas to festive couture, discover your ensemble in
          a space made for celebration and creativity.
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          <Link
            href="/contact"
            className="label inline-flex items-center bg-paper px-8 py-[0.9rem] text-ink transition-opacity hover:opacity-80"
          >
            Book an Appointment
          </Link>
          <Link
            href="/contact"
            className="label text-paper underline-offset-4 transition-opacity hover:opacity-70 hover:underline"
          >
            Visit Us
          </Link>
        </div>
      </div>
    </section>
  );
}
