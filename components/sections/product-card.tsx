"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye, Heart } from "lucide-react";
import { useState } from "react";

import { QuickViewSheet } from "@/components/commerce/quick-view-sheet";
import { formatMoney } from "@/lib/money";
import type { Product } from "@/lib/shopify/types";
import { cn } from "@/lib/utils";

/**
 * Product card with a per-card image carousel — the reference swipes
 * through each product's shots right on the card, rather than only
 * showing the featured image. Falls back to a single static image when a
 * product has only one shot (most of the catalogue).
 */
export function ProductCard({
  product,
  sizes = "(max-width: 768px) 60vw, 300px",
  priority = false,
}: {
  product: Product;
  sizes?: string;
  priority?: boolean;
}) {
  const images = product.images.length ? product.images : product.featuredImage ? [product.featuredImage] : [];
  const [index, setIndex] = useState(0);
  const multi = images.length > 1;
  const [wishlisted, setWishlisted] = useState(false);
  const [quickView, setQuickView] = useState(false);

  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + images.length) % images.length);

  return (
    <div className="group relative">
      {/* data-card-media is the hook the one-per-row phone grids size
          against — see "ONE CARD PER ROW ON A PHONE" in globals.css. It
          does nothing in a grid that has not opted in with .grid-peek. */}
      <Link
        href={`/products/${product.handle}`}
        data-card-media
        className="relative block aspect-[2/3] overflow-hidden bg-paper-deep"
      >
        {images.length ? (
          images.map((image, i) => (
            <Image
              key={image.url}
              src={image.url}
              alt={image.altText ?? product.title}
              fill
              sizes={sizes}
              priority={priority && i === 0}
              className={cn(
                "object-cover transition-opacity duration-500",
                i === index ? "opacity-100" : "opacity-0",
              )}
            />
          ))
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-ink-mute">
            {product.title}
          </div>
        )}
      </Link>

      <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
        <button
          type="button"
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          onClick={(e) => {
            e.preventDefault();
            setWishlisted((w) => !w);
          }}
          className="flex h-7 w-7 items-center justify-center bg-paper/80 text-ink transition-colors hover:bg-paper"
        >
          <Heart className={cn("h-3.5 w-3.5", wishlisted && "fill-ink")} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label="Quick view"
          onClick={(e) => {
            e.preventDefault();
            setQuickView(true);
          }}
          className="flex h-7 w-7 items-center justify-center bg-paper/80 text-ink transition-colors hover:bg-paper"
        >
          <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      </div>

      {multi ? (
        <>
          <button
            type="button"
            aria-label="Previous image"
            onClick={() => go(-1)}
            className="absolute left-2 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center bg-paper/80 text-ink opacity-0 transition-opacity group-hover:opacity-100"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-3.5 w-3.5">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next image"
            onClick={() => go(1)}
            className="absolute right-2 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center bg-paper/80 text-ink opacity-0 transition-opacity group-hover:opacity-100"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-3.5 w-3.5">
              <polyline points="9 6 15 12 9 18" />
            </svg>
          </button>

          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center gap-1.5">
            {images.map((image, i) => (
              <span
                key={image.url}
                className={cn(
                  "h-1 w-1 rounded-full transition-all",
                  i === index ? "w-3 bg-paper" : "bg-paper/50",
                )}
              />
            ))}
          </div>
        </>
      ) : null}

      <div className="pt-3">
        <h3 className="text-[0.8125rem] font-medium leading-snug text-ink">
          <Link href={`/products/${product.handle}`}>{product.title}</Link>
        </h3>
        <p className="mt-1 flex items-baseline gap-2 text-xs font-light text-ink-soft">
          {formatMoney(product.price)}
          {product.compareAtPrice ? (
            <span className="text-ink-mute line-through">
              {formatMoney(product.compareAtPrice)}
            </span>
          ) : null}
        </p>
      </div>

      <QuickViewSheet product={product} open={quickView} onOpenChange={setQuickView} />
    </div>
  );
}
