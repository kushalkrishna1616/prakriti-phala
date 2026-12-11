"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, Check, Heart, ShieldAlert, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import { StockBadge } from "@/components/product/StockBadge";
import { WeightSelector } from "@/components/product/WeightSelector";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { getDefaultVariant, getVariantById } from "@/lib/catalog/pricing";
import { Link } from "@/lib/i18n/navigation";
import type { ProductRecord } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

function QuickViewBody({
  product,
  onClose,
}: {
  product: ProductRecord;
  onClose: () => void;
}) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("catalogue");
  const {
    catalogCategories,
    wishlistIds,
    toggleWishlistPreview,
    addToCartPreview,
    setCartOpen,
  } = useStorePreview();

  const defaultVariant = getDefaultVariant(product);
  const [selectedVariantId, setSelectedVariantId] = React.useState(
    defaultVariant?.id ?? ""
  );
  const [quantity, setQuantity] = React.useState(1);
  const [activeSlotIdx, setActiveSlotIdx] = React.useState(0);
  const [addedFeedback, setAddedFeedback] = React.useState(false);

  const activeVariant = getVariantById(product, selectedVariantId);
  const isWishlisted = wishlistIds.includes(product.id);
  const activeSlot = product.media[activeSlotIdx] ?? product.media[0];

  const primaryName =
    locale === "te" && product.name.te ? product.name.te : product.name.en;
  const secondaryName =
    locale === "te" && product.name.te
      ? product.name.en
      : product.name.te ?? null;

  const handleAdd = () => {
    if (!activeVariant) return;
    addToCartPreview(
      product,
      `${product.name.en} (${activeVariant.label}) added to bag`,
      activeVariant.id,
      quantity
    );
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1200);
  };

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
      {/* Left: 4:5 Placeholder Gallery + 4 Slot Thumbnails */}
      <div className="md:col-span-5 space-y-3">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[12px] border border-ivory-300 bg-ivory-200 flex flex-col justify-between text-center">
          {activeSlot?.url ? (
            <>
              <OptimizedImage
                src={activeSlot.url}
                alt={activeSlot.alt.en || product.name.en}
                fill
                sizes="(max-width: 768px) 92vw, 380px"
                className="object-cover"
              />
              {product.status !== "published" && (
                <div className="absolute left-3 top-3">
                  <Badge variant="placeholder">{t("draftBadge")}</Badge>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-full flex-col justify-between p-4">
              <div className="flex items-center justify-between gap-2">
                {product.status !== "published" ? (
                  <Badge variant="placeholder">{t("draftBadge")}</Badge>
                ) : (
                  <span />
                )}
                <span className="text-[11px] uppercase tracking-[0.12em] text-brown-700">
                  {locale === "te"
                    ? activeSlot?.slotLabel.te
                    : activeSlot?.slotLabel.en}
                </span>
              </div>

              <div className="my-auto flex flex-col items-center gap-2 px-2">
                <span
                  lang="te"
                  className="te-display text-2xl font-semibold text-forest-700"
                >
                  {product.name.te ?? "—"}
                </span>
                <span className="text-xs uppercase tracking-[0.12em] text-gold-ink">
                  {t("photoPending")}
                </span>
              </div>

              <span className="text-[11px] text-brown-700">
                Slot {activeSlotIdx + 1} / {product.media.length}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {product.media.map((slot, idx) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => setActiveSlotIdx(idx)}
              className={cn(
                "rounded-[8px] border px-1.5 py-2 text-[10px] font-medium transition-colors cursor-pointer",
                idx === activeSlotIdx
                  ? "border-forest-700 bg-forest-100 text-forest-800"
                  : "border-ivory-300 bg-ivory-200/70 text-brown-700 hover:border-gold-500"
              )}
            >
              {locale === "te" ? slot.slotLabel.te : slot.slotLabel.en}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Quick View Purchase Controls */}
      <div className="md:col-span-7 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
              {catalogCategories.find((c) => c.slug === product.categorySlug)
                ?.name.en ?? product.categorySlug}
            </span>
            <StockBadge
              stock={activeVariant?.stock ?? null}
              isDraft={product.status !== "published"}
            />
          </div>

          <div>
            <DialogPrimitive.Title className="font-display text-2xl sm:text-3xl font-semibold text-brown-900 leading-tight">
              {primaryName}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-1 text-sm text-brown-700">
              {secondaryName ?? product.categorySlug}
            </DialogPrimitive.Description>
          </div>

          <PriceDisplay
            amountPaise={activeVariant?.pricePaise}
            isDemo={
              product.status !== "published" ||
              Boolean(activeVariant?.isDemoVariant)
            }
            demoLabel={t("draftBadge")}
            size="lg"
          />

          <div className="pt-1 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brown-700">
              {t("selectWeight")}
            </p>
            <WeightSelector
              variants={product.variants}
              selectedId={activeVariant?.id ?? ""}
              onChange={setSelectedVariantId}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <QuantityStepper value={quantity} onChange={setQuantity} />

            <Button
              type="button"
              variant="primary"
              disabled={
                product.status !== "published" ||
                Boolean(activeVariant?.isDemoVariant) ||
                (activeVariant !== null &&
                  typeof activeVariant.stock === "number" &&
                  activeVariant.stock <= 0)
              }
              onClick={handleAdd}
              className="flex-1 min-w-[160px]"
            >
              {product.status !== "published" ? (
                <span>Unavailable</span>
              ) : activeVariant !== null &&
                typeof activeVariant.stock === "number" &&
                activeVariant.stock <= 0 ? (
                <span>Out of Stock</span>
              ) : addedFeedback ? (
                <>
                  <Check className="h-4 w-4 stroke-[2]" />
                  <span>{t("added")}</span>
                </>
              ) : (
                <span>{t("addToCart")}</span>
              )}
            </Button>

            <button
              type="button"
              onClick={() =>
                toggleWishlistPreview(
                  product.id,
                  isWishlisted
                    ? `${product.name.en} removed from wishlist`
                    : `${product.name.en} saved to wishlist`
                )
              }
              aria-label={
                isWishlisted
                  ? t("wishlistRemove", { name: product.name.en })
                  : t("wishlistAdd", { name: product.name.en })
              }
              aria-pressed={isWishlisted}
              className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-ivory-300 bg-ivory-100 text-brown-900 hover:border-gold-500 cursor-pointer"
            >
              <Heart
                className={cn(
                  "h-5 w-5 stroke-[1.5]",
                  isWishlisted && "fill-spice-600 text-spice-600"
                )}
              />
            </button>
          </div>

          {/* Compliance / Placeholder Note */}
          <div className="rounded-[10px] border border-dashed border-gold-500/70 bg-ivory-200/65 p-3 text-xs text-brown-700 flex items-start gap-2.5 leading-relaxed">
            <ShieldAlert className="h-4 w-4 shrink-0 text-gold-ink mt-0.5 stroke-[1.5]" />
            <span>{t("quickViewDisclaimer")}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ivory-300 pt-4">
          <Link
            href={`/product/${product.slug}`}
            onClick={onClose}
            className="inline-flex items-center gap-2 text-sm font-semibold text-forest-700 hover:text-spice-600"
          >
            <span>{t("viewFullDetails")}</span>
            <ArrowRight className="h-4 w-4 stroke-[1.5]" />
          </Link>

          <button
            type="button"
            onClick={() => {
              onClose();
              setCartOpen(true);
            }}
            className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-ink hover:text-spice-600 cursor-pointer"
          >
            {t("openCart")}
          </button>
        </div>
      </div>
    </div>
  );
}

export function QuickViewModal() {
  const { quickViewProduct, closeQuickView } = useStorePreview();

  return (
    <DialogPrimitive.Root
      open={Boolean(quickViewProduct)}
      onOpenChange={(open) => {
        if (!open) closeQuickView();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-brown-900/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[820px] max-h-[90vh] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[14px] border border-ivory-300 bg-ivory-100 p-5 sm:p-7 text-brown-900 shadow-lift focus:outline-none">
          {quickViewProduct && (
            <QuickViewBody
              key={quickViewProduct.id}
              product={quickViewProduct}
              onClose={closeQuickView}
            />
          )}

          <DialogPrimitive.Close
            aria-label="Close quick view"
            className="absolute right-3.5 top-3.5 inline-flex h-11 w-11 items-center justify-center rounded-full border border-ivory-300 bg-ivory-100 text-brown-900 hover:border-gold-500 hover:bg-ivory-200 cursor-pointer"
          >
            <X className="h-5 w-5 stroke-[1.5]" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
