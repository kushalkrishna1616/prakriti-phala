"use client";

import * as React from "react";
import { Check, Heart, Plus, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import type { ProductRecord } from "@/lib/catalog/types";
import { cn, formatPaiseToINR } from "@/lib/utils";

interface ProductCardProps {
  product: ProductRecord;
  variant?: "grid" | "compact";
}

export function ProductCard({
  product,
  variant = "grid",
}: ProductCardProps) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("catalogue");
  const {
    wishlistIds,
    toggleWishlistPreview,
    addToCartPreview,
  } = useStorePreview();

  const [justAdded, setJustAdded] = React.useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const defaultVariant =
    product.variants.find((v) => v.isDefault) ?? product.variants[0] ?? null;
  const formattedPrice = formatPaiseToINR(defaultVariant?.pricePaise);

  const primaryName =
    locale === "te" && product.name.te ? product.name.te : product.name.en;
  const secondaryName =
    locale === "te" && product.name.te
      ? product.name.en
      : product.name.te ?? "[Telugu spelling to confirm]";

  const categoryLabel =
    product.categorySlug === "podulu"
      ? locale === "te"
        ? "పొడులు · Podulu"
        : "Podulu"
      : locale === "te"
        ? "పలుకులు · Palukulu"
        : "Palukulu";

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlistPreview(
      product.id,
      isWishlisted
        ? `${product.name.en} removed from saved preview`
        : `${product.name.en} saved to preview wishlist`
    );
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCartPreview(
      product,
      `${product.name.en} added to preview bag`
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article
      id={`product-${product.slug}`}
      className={cn(
        "group relative flex flex-col rounded-[14px] border border-ivory-300 bg-ivory-100 p-3 transition-all duration-200 hover:border-gold-500 hover:shadow-lift",
        "focus-within:border-gold-500"
      )}
    >
      {/* 4:5 Image / Photography Placeholder Container */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[10px] bg-ivory-200 border border-ivory-300/80">
        {/* Subtle contact shadow tint */}
        <div
          className="absolute inset-x-6 bottom-5 h-3 rounded-full bg-brown-900/10 blur-[3px]"
          aria-hidden="true"
        />

        {/* Architectural Real-Photo Placeholder Tile (Spec 1.5 & 8.2: no AI powder images) */}
        <div className="flex h-full w-full flex-col items-center justify-between p-3.5 text-center transition-transform duration-300 group-hover:scale-[1.03]">
          <div className="flex w-full items-start justify-between gap-2">
            <Badge variant="placeholder">{t("draftBadge")}</Badge>

            <button
              type="button"
              onClick={handleWishlist}
              aria-label={
                isWishlisted
                  ? t("wishlistRemove", { name: product.name.en })
                  : t("wishlistAdd", { name: product.name.en })
              }
              aria-pressed={isWishlisted}
              className="inline-flex h-11 w-11 -mt-1.5 -mr-1.5 items-center justify-center rounded-full bg-ivory-100/90 border border-ivory-300 text-brown-900 transition-transform duration-200 hover:border-gold-500 active:scale-95 cursor-pointer"
            >
              <Heart
                className={cn(
                  "h-4 w-4 stroke-[1.6] transition-all duration-200",
                  isWishlisted
                    ? "fill-spice-600 text-spice-600 scale-110"
                    : "text-brown-900"
                )}
              />
            </button>
          </div>

          {/* Minimal botanical bowl-and-leaf silhouette mark */}
          <div className="flex flex-col items-center gap-2 px-2">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-gold-500/70 bg-ivory-100/80">
              <svg
                width="26"
                height="26"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M16 6C12.5 8 11.5 12 16 15C20.5 12 19.5 8 16 6Z"
                  stroke="#345237"
                  strokeWidth="1.4"
                />
                <path
                  d="M7 18C8.5 23 11.8 25.5 16 25.5C20.2 25.5 23.5 23 25 18"
                  stroke="#7A5726"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span
              lang="te"
              className="te-display text-[17px] font-semibold text-forest-700 leading-snug"
            >
              {product.name.te ?? "—"}
            </span>
            <span className="text-[11px] uppercase tracking-[0.12em] text-gold-ink">
              {t("photoPending")}
            </span>
          </div>

          {/* Desktop hover/focus quick-add reveal; always visible on mobile */}
          <div className="w-full pt-1 md:opacity-0 md:translate-y-2 md:transition-all md:duration-200 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:group-focus-within:opacity-100 md:group-focus-within:translate-y-0">
            <button
              type="button"
              onClick={handleQuickAdd}
              className={cn(
                "w-full min-h-[44px] rounded-full px-3 text-xs font-semibold tracking-wide transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5",
                justAdded
                  ? "bg-forest-700 text-ivory-100"
                  : "bg-spice-600 text-ivory-100 hover:bg-spice-700"
              )}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5 stroke-[2]" />
                  <span>{t("added")}</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5 stroke-[2]" />
                  <span>{t("quickAdd")}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Product Typography & Draft Meta */}
      <div className="mt-3.5 flex flex-1 flex-col justify-between gap-2 px-1 pb-1">
        <div>
          <h3
            lang={locale === "te" && product.name.te ? "te" : "en"}
            className={cn(
              "font-semibold text-brown-900 leading-snug",
              locale === "te" && product.name.te
                ? "te-display text-[18px]"
                : "font-display text-[17px]"
            )}
          >
            {primaryName}
          </h3>
          <p
            lang={locale === "te" ? "en" : "te"}
            className={cn(
              "mt-0.5 text-sm leading-snug",
              product.name.te === null
                ? "text-gold-ink text-xs italic"
                : locale === "te"
                  ? "text-brown-700 font-sans"
                  : "te-run text-brown-700"
            )}
          >
            {secondaryName}
          </p>
        </div>

        <div className="pt-1 border-t border-ivory-300/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
            <span className="uppercase tracking-[0.12em] font-semibold text-forest-700">
              {categoryLabel}
            </span>
            <span className="font-medium text-brown-900">
              {formattedPrice ? `From ${formattedPrice}` : t("priceNotSet")}
            </span>
          </div>

          {variant === "grid" && (
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-ivory-300 bg-ivory-200/70 px-2.5 py-1 text-[11px] text-brown-700">
                <Sparkles className="h-3 w-3 text-gold-ink stroke-[1.5]" aria-hidden="true" />
                {t("weightPlaceholder")}
              </span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
