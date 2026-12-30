import { ProductCard } from "@/components/sections/product-card";
import { Arrow } from "@/components/ui/arrow";
import type { Product } from "@/lib/shopify/types";
import Link from "next/link";

/**
 * Two rows of four — the reference's grid, not a horizontal scroller.
 * The header stays quiet: a small serif title and a small "Explore More"
 * link, neither of them a section-headline moment.
 */
export function ProductRail({
  title,
  href,
  products,
}: {
  title: string;
  href: string;
  products: Product[];
}) {
  if (!products.length) return null;

  return (
    <section className="bg-paper pt-(--space-section-sm) pb-(--space-section)">
      <div className="container-edge mb-6 flex items-center justify-between gap-4">
        <h2 className="font-serif text-lg font-medium tracking-tight text-ink sm:text-xl">
          {title}
        </h2>
        <Link
          href={href}
          className="label group inline-flex shrink-0 items-center gap-1.5 text-[0.6875rem] text-ink-soft transition-colors hover:text-ink"
        >
          Explore More
          <Arrow className="h-2.5 w-2.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>

      <div className="grid-peek container-edge grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
        {products.slice(0, 8).map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            sizes="(max-width: 639px) 100vw, (max-width: 1024px) 33vw, 25vw"
          />
        ))}
      </div>
    </section>
  );
}
