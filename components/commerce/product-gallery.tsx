"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";
import type { ShopImage } from "@/lib/shopify/types";

/**
 * Gallery in the reference's shape: a vertical rail of thumbnails on the
 * left and one large main image beside it, the thumbnail you pick swapping
 * the main image in place — not a scrolling column. Below md the rail has
 * no room, so the same images become a horizontal snap track with dots.
 *
 * Selection is local state here rather than the old shared context: the
 * thumbnails and the main image now live in the same component, so nothing
 * across a grid boundary needs to read the current index.
 */
export function ProductGallery({
  images,
  title,
}: {
  images: ShopImage[];
  title: string;
}) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  if (!images.length) {
    return <div className="aspect-[4/5] w-full bg-paper-deep" />;
  }

  const current = images[Math.min(index, images.length - 1)];

  /* Which frame the mobile track has landed on. Derived from scroll
     position so a flick that crosses two frames still reports the one on
     screen. */
  function onScroll() {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  }

  return (
    <div>
      {/* Desktop: thumbnail rail + single main image. */}
      <div className="hidden gap-3 md:flex lg:gap-4">
        {images.length > 1 ? (
          <div className="flex w-[68px] shrink-0 flex-col gap-2 lg:w-[80px]">
            {images.map((img, i) => (
              <button
                key={img.url}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`View image ${i + 1}`}
                aria-current={i === index || undefined}
                className={cn(
                  "relative aspect-[4/5] w-full overflow-hidden border transition-colors",
                  i === index ? "border-ink" : "border-rule hover:border-ink-mute",
                )}
              >
                <Image
                  src={img.url}
                  alt=""
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}

        <div className="relative aspect-[4/5] flex-1 overflow-hidden bg-paper-deep">
          <ZoomableImage
            key={current.url}
            src={current.url}
            alt={current.altText ?? `${title} — view ${index + 1}`}
            priority
          />
        </div>
      </div>

      {/* Mobile: horizontal snap track with dots. */}
      <div className="md:hidden">
        <div
          ref={track}
          onScroll={onScroll}
          data-lenis-prevent-horizontal
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <div
              key={img.url}
              className="relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden bg-paper-deep"
            >
              <Image
                src={img.url}
                alt={img.altText ?? `${title} — view ${i + 1}`}
                fill
                priority={i === 0}
                loading={i === 0 ? undefined : "lazy"}
                sizes="100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {images.length > 1 ? (
          <div className="mt-3 flex justify-center gap-1.5">
            {images.map((img, i) => (
              <button
                key={img.url}
                type="button"
                aria-label={`View image ${i + 1}`}
                aria-current={i === index || undefined}
                onClick={() => {
                  const el = track.current;
                  if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
                }}
                className={cn(
                  "h-1.5 w-1.5 rounded-full transition-colors",
                  i === index ? "bg-ink" : "bg-ink/25",
                )}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Cursor-tracked magnify, in place — the cursor position becomes the
 * transform-origin and the frame scales up around it, clipped by the
 * frame's own `overflow-hidden`. The origin is written straight to the
 * element's style on every `mousemove` rather than through React state, so
 * moving the cursor never triggers a render.
 */
function ZoomableImage({
  src,
  alt,
  priority,
}: {
  src: string;
  alt: string;
  priority?: boolean;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [zoomed, setZoomed] = useState(false);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = imgRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.transformOrigin = `${x}% ${y}%`;
  }

  return (
    <div
      onMouseMove={handleMove}
      onMouseEnter={() => setZoomed(true)}
      onMouseLeave={() => setZoomed(false)}
      className="absolute inset-0"
    >
      <Image
        ref={imgRef}
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes="(max-width: 767px) 100vw, 45vw"
        className={cn(
          "object-cover transition-transform duration-300 ease-out",
          zoomed && "md:scale-[2]",
        )}
      />
    </div>
  );
}
