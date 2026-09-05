"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { useCart } from "@/components/commerce/cart-provider";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatMoney } from "@/lib/money";
import type { Product } from "@/lib/shopify/types";
import { cn } from "@/lib/utils";

/**
 * A lightweight preview of the product buy panel, for browsing without
 * leaving the grid. Only the size axis is offered here — made-to-measure
 * and the other option axes stay on the full PDP ("View Full Details"),
 * since a quick look is the wrong place to open that flow.
 */
export function QuickViewSheet({
  product,
  open,
  onOpenChange,
}: {
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const images = product.images.length
    ? product.images
    : product.featuredImage
      ? [product.featuredImage]
      : [];
  const [index, setIndex] = useState(0);
  const multi = images.length > 1;
  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + images.length) % images.length);

  const sizeAxis = useMemo(
    () => product.options.find((o) => /size/i.test(o.name) && o.values.length > 0),
    [product.options],
  );

  const [size, setSize] = useState<string | undefined>(() => {
    if (!sizeAxis) return undefined;
    const firstAvailable =
      product.variants.find((v) => v.availableForSale) ?? product.variants[0];
    return firstAvailable?.selectedOptions.find((o) => o.name === sizeAxis.name)?.value;
  });

  const variant = useMemo(() => {
    if (!sizeAxis) return product.variants[0];
    return product.variants.find((v) =>
      v.selectedOptions.some((o) => o.name === sizeAxis.name && o.value === size),
    );
  }, [product.variants, sizeAxis, size]);

  const { add, busy } = useCart();
  const [adding, setAdding] = useState(false);
  const price = variant?.price ?? product.price;
  const soldOut = Boolean(variant && !variant.availableForSale);

  async function onAdd() {
    if (!variant) return;
    setAdding(true);
    try {
      await add(variant.id, 1);
      onOpenChange(false);
    } finally {
      setAdding(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setIndex(0);
      }}
    >
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto bg-paper p-0 sm:max-w-md">
        <div className="relative aspect-[3/4] shrink-0 bg-paper-deep">
          {images.map((image, i) => (
            <Image
              key={image.url}
              src={image.url}
              alt={image.altText ?? product.title}
              fill
              sizes="480px"
              className={cn(
                "object-cover transition-opacity duration-500",
                i === index ? "opacity-100" : "opacity-0",
              )}
            />
          ))}

          {multi ? (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => go(-1)}
                className="absolute left-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center bg-paper/80 text-ink transition-colors hover:bg-paper"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-3.5 w-3.5">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => go(1)}
                className="absolute right-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center bg-paper/80 text-ink transition-colors hover:bg-paper"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-3.5 w-3.5">
                  <polyline points="9 6 15 12 9 18" />
                </svg>
              </button>

              <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5">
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
        </div>

        <div className="flex flex-1 flex-col px-6 py-6">
          {product.productType ? (
            <span className="eyebrow">{product.productType}</span>
          ) : null}

          <SheetTitle className="mt-1 font-serif text-base font-medium leading-snug text-ink">
            {product.title}
          </SheetTitle>

          {sizeAxis ? (
            <div className="mt-6">
              <span className="label text-ink-soft">Size</span>
              <div className="mt-2 grid grid-cols-6 gap-1.5">
                {sizeAxis.values.map((value) => {
                  const candidate = product.variants.find((v) =>
                    v.selectedOptions.some((o) => o.name === sizeAxis.name && o.value === value),
                  );
                  const unavailable = candidate ? !candidate.availableForSale : true;
                  const active = size === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={unavailable}
                      onClick={() => setSize(value)}
                      className={cn(
                        "label border py-2 text-center text-[0.625rem] transition-colors",
                        active
                          ? "border-ink bg-ink text-paper"
                          : "border-rule text-ink hover:border-ink",
                        unavailable &&
                          "cursor-not-allowed border-rule text-ink-mute line-through opacity-40 hover:border-rule",
                      )}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <p className="mt-6 flex items-baseline gap-2 font-serif text-lg text-ink">
            {formatMoney(price)}
            {product.compareAtPrice ? (
              <span className="text-sm font-normal text-ink-mute line-through">
                {formatMoney(product.compareAtPrice)}
              </span>
            ) : null}
          </p>
          <p className="mt-1 text-xs text-ink-mute">
            MRP. Inclusive of taxes. Shipping calculated at checkout.
          </p>

          <button
            type="button"
            onClick={onAdd}
            disabled={adding || busy || soldOut || !variant}
            className="label mt-6 w-full bg-ink py-3.5 text-paper transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            {soldOut ? "Sold out" : adding ? "Adding…" : "Add to Cart"}
          </button>

          <Link
            href={`/products/${product.handle}`}
            onClick={() => onOpenChange(false)}
            className="eyebrow mt-4 text-center underline underline-offset-4 transition-colors hover:text-ink"
          >
            View Full Details
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
