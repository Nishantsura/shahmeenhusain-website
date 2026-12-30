"use client";

import { Ruler, Scissors } from "lucide-react";
import { useMemo, useState } from "react";

import { useCart } from "@/components/commerce/cart-provider";
import { SizeGuideSheet } from "@/components/commerce/size-guide-sheet";
import { formatMoney } from "@/lib/money";
import { addToCart } from "@/lib/shopify/cart";
import {
  basePatternSize,
  customSizeAttributes,
  customSizeSummary,
  measurementFields,
  type CustomSize,
} from "@/lib/size-guide";
import { HAIRLINE } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { Product, Variant } from "@/lib/shopify/types";

/**
 * The buy panel: price, size axes, made-to-measure, and the two CTAs.
 *
 * Ordered to match the reference PDP — price with the tax note, the size
 * run with a size-chart link, the made-to-order badge, then Add to Cart
 * beside Buy It Now. Buy It Now adds the line and jumps straight to the
 * Shopify checkout rather than opening the drawer.
 *
 * Variant selection matches on every option axis rather than only the one
 * named "Size", so a size+colour product cannot resolve to the first
 * variant carrying the chosen size whatever its colour.
 */
export function ProductBuy({ product }: { product: Product }) {
  const axes = useMemo(
    () => product.options.filter((o) => o.values.length > 0),
    [product.options],
  );

  const sizeAxis = useMemo(
    () => axes.find((a) => /size/i.test(a.name)),
    [axes],
  );

  const [selected, setSelected] = useState<Record<string, string>>(() => {
    // Preselect the first combination that is actually purchasable.
    const firstAvailable =
      product.variants.find((v) => v.availableForSale) ?? product.variants[0];
    if (!firstAvailable) return {};
    return Object.fromEntries(
      firstAvailable.selectedOptions.map((o) => [o.name, o.value]),
    );
  });

  const [custom, setCustom] = useState<CustomSize | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideTab, setGuideTab] = useState<"chart" | "custom">("chart");

  const [status, setStatus] = useState<"idle" | "adding" | "added" | "error">(
    "idle",
  );
  const [buying, setBuying] = useState(false);

  const { add } = useCart();

  const fields = useMemo(
    () => measurementFields(product.productType),
    [product.productType],
  );

  /* Sizes the store actually cuts this piece in — not the whole house
     chart, and not sizes that are sold out. */
  const sellableSizes = useMemo(() => {
    if (!sizeAxis) return [];
    return sizeAxis.values.filter((value) =>
      product.variants.some(
        (v) =>
          v.availableForSale &&
          v.selectedOptions.some(
            (o) => o.name === sizeAxis.name && o.value === value,
          ),
      ),
    );
  }, [product.variants, sizeAxis]);

  /* A made-to-measure order still has to sit on a real variant, so the
     size the customer picked is replaced by the base pattern nearest their
     bust. The measurements on the line are what the atelier works to; this
     only decides which block they start from. */
  const effective = useMemo(() => {
    if (!custom || !sizeAxis) return selected;
    const base = basePatternSize(custom, sellableSizes);
    return base ? { ...selected, [sizeAxis.name]: base } : selected;
  }, [custom, selected, sizeAxis, sellableSizes]);

  const variant: Variant | undefined = useMemo(() => {
    if (!product.variants.length) return undefined;
    return product.variants.find((v) =>
      v.selectedOptions.every((o) => effective[o.name] === o.value),
    );
  }, [product.variants, effective]);

  const variantFor = (name: string, value: string) =>
    product.variants.find((v) =>
      v.selectedOptions.every((o) =>
        o.name === name ? o.value === value : selected[o.name] === o.value,
      ),
    );

  const price = variant?.price ?? product.price;
  const soldOut = Boolean(variant && !variant.availableForSale);
  const attributes = () =>
    custom ? customSizeAttributes(custom, fields) : [];

  async function onAdd() {
    if (!variant) {
      setStatus("error");
      window.setTimeout(() => setStatus("idle"), 1600);
      return;
    }
    setStatus("adding");
    try {
      await add(variant.id, 1, attributes());
      setStatus("added");
      window.setTimeout(() => setStatus("idle"), 1400);
    } catch (err) {
      console.error("[Shahmeen] Add to cart failed:", err);
      setStatus("error");
      window.setTimeout(() => setStatus("idle"), 1600);
    }
  }

  /* Buy It Now leaves the site for the Shopify checkout, so it goes
     straight to the server action for the fresh cart's checkoutUrl rather
     than through the drawer's cart state. */
  async function onBuyNow() {
    if (!variant || buying) return;
    setBuying(true);
    try {
      const cart = await addToCart(variant.id, 1, attributes());
      window.location.assign(cart.checkoutUrl);
    } catch (err) {
      console.error("[Shahmeen] Buy it now failed:", err);
      setBuying(false);
    }
  }

  function openGuide(tab: "chart" | "custom") {
    setGuideTab(tab);
    setGuideOpen(true);
  }

  const addLabel =
    status === "adding"
      ? "Adding…"
      : status === "added"
        ? "Added to bag"
        : status === "error"
          ? "Try again"
          : "Add to Cart";

  return (
    <div>
      <div className="flex items-baseline gap-3 font-serif text-2xl text-ink">
        {formatMoney(price)}
        {product.compareAtPrice ? (
          <span className="text-base text-ink-mute line-through">
            {formatMoney(product.compareAtPrice)}
          </span>
        ) : null}
      </div>
      <p className="mt-1.5 text-xs text-ink-mute">
        Inclusive of taxes. Shipping across India is complimentary.
      </p>

      <div className="mt-7">
        {axes.map((axis) => {
          const isSize = axis === sizeAxis;
          return (
            <div key={axis.name}>
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <span className="label text-ink-soft">
                  {axis.name}
                  {isSize && custom ? (
                    <span className="text-ink">: Made to measure</span>
                  ) : null}
                </span>
                {isSize ? (
                  <button
                    type="button"
                    onClick={() => openGuide("chart")}
                    className="eyebrow group inline-flex items-center gap-1.5 underline-offset-4 transition-colors hover:text-ink"
                  >
                    {/* The one control on the panel that opens something
                        rather than selecting something — the rule marks it
                        out of the row of size chips. */}
                    <Ruler
                      aria-hidden
                      strokeWidth={HAIRLINE}
                      className="h-3.5 w-3.5"
                    />
                    <span className="group-hover:underline">Size Chart</span>
                  </button>
                ) : null}
              </div>

              {/* A collapsed grid rather than gapped chips: shared hairlines
                  read as one segmented control, which is what the size run
                  is, and it holds its shape at nine values. */}
              <div
                className={cn(
                  "grid border-l border-t border-rule",
                  axis.values.length > 6
                    ? "grid-cols-4 sm:grid-cols-5"
                    : "grid-cols-3",
                )}
              >
                {axis.values.map((value) => {
                  const candidate = variantFor(axis.name, value);
                  const unavailable = candidate
                    ? !candidate.availableForSale
                    : true;
                  const active =
                    !(isSize && custom) && selected[axis.name] === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={unavailable}
                      onClick={() => {
                        if (isSize) setCustom(null);
                        setSelected((s) => ({ ...s, [axis.name]: value }));
                      }}
                      className={cn(
                        "label border-b border-r border-rule py-3.5 transition-colors",
                        active
                          ? "bg-ink text-paper"
                          : "text-ink hover:bg-paper-deep",
                        unavailable &&
                          "cursor-not-allowed text-ink-mute line-through opacity-45 hover:bg-transparent",
                      )}
                    >
                      {value}
                    </button>
                  );
                })}
                {/* "Custom" sits in the same run as the sizes in the
                    reference; here it opens the made-to-measure sheet. */}
                {isSize ? (
                  <button
                    type="button"
                    onClick={() => openGuide("custom")}
                    className={cn(
                      "label border-b border-r border-rule py-3.5 transition-colors",
                      custom
                        ? "bg-ink text-paper"
                        : "text-ink hover:bg-paper-deep",
                    )}
                  >
                    Custom
                  </button>
                ) : null}
              </div>

              {isSize && custom ? (
                <div className="mt-3 border border-ink bg-paper-deep px-4 py-3.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="label flex items-center gap-2 text-ink">
                      <Scissors
                        aria-hidden
                        strokeWidth={HAIRLINE}
                        className="h-3.5 w-3.5 text-ink-soft"
                      />
                      Made to Measure
                    </span>
                    <span className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => openGuide("custom")}
                        className="eyebrow underline underline-offset-4 transition-colors hover:text-ink"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustom(null)}
                        className="eyebrow underline underline-offset-4 transition-colors hover:text-ink"
                      >
                        Remove
                      </button>
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-ink-soft">
                    {customSizeSummary(custom, fields)}
                  </p>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Made-to-order badge, in the reference's place between the size run
          and the CTAs. */}
      <p className="mt-6 flex items-center gap-2.5 text-sm text-ink-soft">
        <span aria-hidden className="h-2 w-2 rounded-full bg-[#4b7a52]" />
        Made to order: cut in our Hyderabad atelier, dispatched in 2–3 weeks.
        {custom ? " Made-to-measure available." : ""}
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onAdd}
          disabled={status === "adding" || soldOut}
          className="label border border-ink py-4 text-ink transition-colors hover:bg-ink hover:text-paper disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-ink"
        >
          {soldOut ? "Sold out" : addLabel}
        </button>

        <button
          type="button"
          onClick={onBuyNow}
          disabled={buying || soldOut}
          className="label group relative flex items-center justify-center gap-3 bg-ink py-4 text-paper transition-opacity duration-500 hover:opacity-80 disabled:opacity-50"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-[4px] border border-paper/25"
          />
          {buying ? "One moment…" : "Buy It Now"}
        </button>
      </div>

      <SizeGuideSheet
        open={guideOpen}
        onOpenChange={setGuideOpen}
        initialTab={guideTab}
        productType={product.productType}
        availableSizes={sellableSizes}
        selectedSize={
          custom || !sizeAxis ? undefined : selected[sizeAxis.name]
        }
        onSelectSize={(size) => {
          if (!sizeAxis) return;
          setCustom(null);
          setSelected((s) => ({ ...s, [sizeAxis.name]: size }));
        }}
        custom={custom}
        onSaveCustom={setCustom}
        onClearCustom={() => setCustom(null)}
      />
    </div>
  );
}
