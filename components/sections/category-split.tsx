import Image from "next/image";
import Link from "next/link";

export type SplitPanel = {
  title: string;
  href: string;
  image?: string;
};

/**
 * Full-bleed category split — the reference's Womenswear/Menswear
 * layout. Shahmeen Husain doesn't carry menswear, so the panels here
 * are the house's own lines instead; the visual pattern (edge-to-edge
 * photographs, each with its own heading and one "Shop Here" action)
 * is kept exactly.
 *
 * Takes two or three panels. A panel without a photograph is dropped
 * rather than rendered empty, so a panel whose collection does not yet
 * exist in Shopify simply doesn't appear — and appears on its own the
 * day it does, with no code change. Below two the split has no shape
 * left, so the section stands down entirely.
 */
export function CategorySplit({ panels }: { panels: SplitPanel[] }) {
  const shown = panels.filter((p) => p.image).slice(0, 3);
  if (shown.length < 2) return null;

  return (
    <section
      className={
        shown.length === 3
          ? "grid grid-cols-1 md:grid-cols-3"
          : "grid grid-cols-1 md:grid-cols-2"
      }
    >
      {shown.map((panel) => (
        <Link
          key={panel.href}
          href={panel.href}
          className="group relative flex h-[70vh] min-h-[420px] items-end justify-center overflow-hidden md:h-[85vh]"
        >
          <Image
            src={panel.image!}
            alt=""
            fill
            sizes={
              shown.length === 3
                ? "(max-width: 767px) 100vw, 33vw"
                : "(max-width: 767px) 100vw, 50vw"
            }
            className="object-cover object-[50%_20%] transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent"
          />
          <div className="relative z-10 flex flex-col items-center gap-4 pb-[clamp(2rem,6vh,3.5rem)] text-center">
            <h2 className="font-serif text-[clamp(1.5rem,2.6vw,2.25rem)] font-light leading-[1.05] tracking-[-0.01em] text-paper">
              {panel.title}
            </h2>
            <span className="btn group-hover:opacity-80">
              Shop Here
            </span>
          </div>
        </Link>
      ))}
    </section>
  );
}
