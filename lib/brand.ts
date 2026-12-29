/**
 * House facts — address, contact, fulfilment terms.
 *
 * One source of truth on purpose. These strings were wrong in six
 * different files (the atelier read "Lucknow", the WhatsApp number was a
 * placeholder), because each page had typed its own copy. Anything that
 * names the house, its address or its terms reads from here, so the next
 * correction is one edit rather than a grep.
 *
 * Verified against the client's Dec 2026 change list. The atelier is in
 * Hyderabad, not Lucknow.
 */

export const BRAND = {
  name: "Shahmeen Husain",
  city: "Hyderabad",

  address: {
    full: "Shahmeen Husain, Peela Bangla, 8-2-392, Road No. 5, Green Valley, Banjara Hills, Hyderabad, Telangana 500034",
    lines: [
      "Peela Bangla, 8-2-392, Road No. 5",
      "Green Valley, Banjara Hills",
      "Hyderabad, Telangana 500034",
    ],
  },

  /** E.164, no punctuation — wa.me and tel: both want it this way. */
  phoneE164: "919010094496",
  phoneDisplay: "+91 90100 94496",
  email: "online.shahmeenhusain@gmail.com",
  /** Defects and order issues go here, per the returns policy. */
  supportEmail: "info@shahmeenhusain.com",

  instagram: "https://www.instagram.com/byshahmeenhusain",
  facebook: "https://www.facebook.com/byshahmeenhusain/",

  /** Applies to Ready to Ship too — there is no faster lane. */
  dispatch: "2–3 weeks",
  returns:
    "Each piece is made for you, so we do not accept returns or exchanges. We are happy to help with alterations.",
} as const;

/** wa.me link, optionally opening with a message already typed. */
export function whatsappUrl(message?: string): string {
  const base = `https://wa.me/${BRAND.phoneE164}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
