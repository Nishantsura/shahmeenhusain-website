"use client";

import { useState } from "react";

/**
 * The reference PDP's "Ask a Question" form and social share row, folded
 * into the accordion stack of the buy panel.
 *
 * The form is cosmetic for now — like the contact form and newsletter, it
 * has no backend yet (see AGENTS.md / "Not wired up") — so it validates the
 * required fields and shows an acknowledgement rather than posting
 * anywhere. Wire it to a real handler before launch.
 */
export function AskQuestionForm({ productTitle }: { productTitle: string }) {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <p className="copy text-fine">
        Thank you — your question about the {productTitle} has reached the
        atelier. We reply within two working days.
      </p>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
      className="grid gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" name="name" required />
        <Field label="Email" name="email" type="email" required />
      </div>
      <Field label="Phone" name="phone" type="tel" />
      <label className="grid gap-2">
        <span className="label text-ink-soft">
          Message <span aria-hidden className="text-ink-mute">*</span>
        </span>
        <textarea
          name="message"
          required
          rows={4}
          className="resize-none border border-rule bg-transparent px-3.5 py-3 text-sm text-ink transition-colors focus:border-ink focus:outline-none"
        />
      </label>
      <button
        type="submit"
        className="label justify-self-start border border-ink px-8 py-3.5 text-ink transition-colors hover:bg-ink hover:text-paper"
      >
        Send
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-2">
      <span className="label text-ink-soft">
        {label}{" "}
        {required ? (
          <span aria-hidden className="text-ink-mute">
            *
          </span>
        ) : null}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        className="border border-rule bg-transparent px-3.5 py-3 text-sm text-ink transition-colors focus:border-ink focus:outline-none"
      />
    </label>
  );
}

/**
 * Share to the three networks the reference offers. The URL is read at
 * click time so it is always the live product page, with no need to thread
 * an absolute URL down from the server.
 */
export function ShareRow({ title }: { title: string }) {
  function share(network: "facebook" | "twitter" | "pinterest") {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(title);
    const endpoints: Record<typeof network, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      twitter: `https://twitter.com/intent/tweet?url=${url}&text=${text}`,
      pinterest: `https://pinterest.com/pin/create/button/?url=${url}&description=${text}`,
    };
    window.open(endpoints[network], "_blank", "noopener,width=600,height=520");
  }

  return (
    <div className="mt-8 flex items-center gap-6 border-t border-rule pt-6">
      <button
        type="button"
        onClick={() => share("facebook")}
        className="eyebrow transition-colors hover:text-ink"
      >
        Share
      </button>
      <button
        type="button"
        onClick={() => share("twitter")}
        className="eyebrow transition-colors hover:text-ink"
      >
        Tweet
      </button>
      <button
        type="button"
        onClick={() => share("pinterest")}
        className="eyebrow transition-colors hover:text-ink"
      >
        Pin it
      </button>
    </div>
  );
}
