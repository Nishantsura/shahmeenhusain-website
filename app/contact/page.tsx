import type { Metadata } from "next";
import { Fragment } from "react";
import { CalendarDays, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { BRAND, whatsappUrl } from "@/lib/brand";
import { HAIRLINE } from "@/components/ui/icons";

import { ContactForm } from "@/components/sections/contact-form";
import { PageHead } from "@/components/sections/page-head";
import { Reveal } from "@/components/motion/reveal";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Book a bridal appointment, ask about customisation, or reach the Shahmeen Husain atelier.",
};

export default function ContactPage() {
  return (
    <>
      <PageHead
        eyebrow="Contact"
        index="Atelier"
        title="Get in touch"
        text="Whether you have a question about our collections, need styling advice, or wish to book a private appointment — we're here to help."
      />

      <section className="pb-(--space-page)">
        <div className="container-edge grid gap-16 md:grid-cols-2 md:gap-24">
          <Reveal>
            <ContactForm />
          </Reveal>

          <Reveal delay={0.12}>
            <div className="flex flex-col gap-10">
              <div>
                <h2 className="eyebrow mb-4 flex items-center gap-2.5">
                  <MapPin
                    aria-hidden
                    strokeWidth={HAIRLINE}
                    className="h-3.5 w-3.5 text-ink-mute"
                  />
                  Visit the atelier
                </h2>
                <p className="copy">
                  Shahmeen Husain Flagship Store
                  {BRAND.address.lines.map((line) => (
                    <Fragment key={line}>
                      <br />
                      {line}
                    </Fragment>
                  ))}
                  <br />
                  India
                </p>
              </div>

              <div>
                <h2 className="eyebrow mb-4">Contact</h2>
                {/* Three ways to reach the house, each with its own mark:
                    this is a list people scan for the one channel they
                    want, not a paragraph they read. */}
                <ul className="copy flex flex-col gap-2.5">
                  <li className="flex items-center gap-3">
                    <MessageCircle
                      aria-hidden
                      strokeWidth={HAIRLINE}
                      className="h-4 w-4 shrink-0 text-ink-mute"
                    />
                    <a
                      href={whatsappUrl()}
                      target="_blank"
                      rel="noopener"
                      className="transition-colors hover:text-ink"
                    >
                      WhatsApp — chat with us
                    </a>
                  </li>
                  <li className="flex items-center gap-3">
                    <Phone
                      aria-hidden
                      strokeWidth={HAIRLINE}
                      className="h-4 w-4 shrink-0 text-ink-mute"
                    />
                    <a
                      href={`tel:+${BRAND.phoneE164}`}
                      className="transition-colors hover:text-ink"
                    >
                      {BRAND.phoneDisplay}
                    </a>
                  </li>
                  <li className="flex items-center gap-3">
                    <Mail
                      aria-hidden
                      strokeWidth={HAIRLINE}
                      className="h-4 w-4 shrink-0 text-ink-mute"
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

              <div>
                <h2 className="eyebrow mb-4 flex items-center gap-2.5">
                  <CalendarDays
                    aria-hidden
                    strokeWidth={HAIRLINE}
                    className="h-3.5 w-3.5 text-ink-mute"
                  />
                  Appointments
                </h2>
                <p className="copy max-w-[42ch]">
                  Bridal consultations are by appointment so we can give you the
                  room and the time. Tell us your dates and we will build the
                  fitting schedule around them.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
