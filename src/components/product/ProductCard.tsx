"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Check, Eye, Heart, Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { WeightSelector } from "@/components/product/WeightSelector";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Badge } from "@/components/ui/badge";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { getDefaultVariant, getVariantById } from "@/lib/catalog/pricing";
import { Link } from "@/lib/i18n/navigation";
import type { ProductRecord } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: ProductRecord;
  variant?: "grid" | "compact" | "wishlist";
}

export function ProductCard({
  product,
  variant = "grid",
}: ProductCardProps) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("catalogue");
  const {
    catalogCategories,
    wishlistIds,
    toggleWishlistPreview,
    addToCartPreview,
    moveWishlistToCart,
    openQuickView,
    reduceMotion,
  } = useStorePreview();

  const defaultVariant = getDefaultVariant(product);
  const [selectedVariantId, setSelectedVariantId] = React.useState(
    defaultVariant?.id ?? ""
  );
  const [justAdded, setJustAdded] = React.useState(false);

  const activeVariant = getVariantById(product, selectedVariantId);
  const isWishlisted = wishlistIds.includes(product.id);
  const primaryImageUrl =
    product.media.find((m) => Boolean(m.url))?.url ?? null;
  const isOutOfStock =
    activeVariant !== null &&
    typeof activeVariant.stock === "number" &&
    activeVariant.stock <= 0;

  const primaryName =
    locale === "te" && product.name.te ? product.name.te : product.name.en;
  const secondaryName =
    locale === "te" && product.name.te
      ? product.name.en
      : product.name.te ?? null;

  const matchedCat = catalogCategories.find(
    (c) => c.slug === product.categorySlug
  );
  const categoryLabel = matchedCat
    ? locale === "te" && matchedCat.name.te
      ? matchedCat.name.te
      : matchedCat.name.en
    : product.categorySlug;

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlistPreview(
      product.id,
      isWishlisted
        ? `${product.name.en} removed from wishlist`
        : `${product.name.en} saved to wishlist`
    );
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openQuickView(product);
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeVariant) return;
    addToCartPreview(
      product,
      `${product.name.en} (${activeVariant.label}) added to bag`,
      activeVariant.id,
      1
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article
      id={`product-${product.slug}`}
      className={cn(
        "group relative flex flex-col rounded-[14px] border border-ivory-300 bg-ivory-100 p-2.5 sm:p-3 transition-all duration-200 hover:border-gold-500 hover:shadow-lift",
        "focus-within:border-gold-500"
      )}
    >
      {/* 4:5 Image / Photography Placeholder Container */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[10px] bg-ivory-200 border border-ivory-300/80">
        {/* Soft contact shadow tint */}
        <div
          className="absolute inset-x-6 bottom-5 h-3 rounded-full bg-brown-900/10 blur-[3px]"
          aria-hidden="true"
        />

        {/* Clickable Image Area linking to Product Detail Page */}
        <Link
          href={`/product/${product.slug}`}
          aria-label={product.name.en}
          className="relative flex h-full w-full flex-col items-center justify-center text-center transition-transform duration-300 group-hover:scale-[1.03]"
        >
          {primaryImageUrl ? (
            <OptimizedImage
              src={primaryImageUrl}
              alt={`${product.name.en} (${categoryLabel}) — Prakriti Phala`}
              fill
              sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 24vw"
              className="object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 p-3 px-1">
              <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border border-dashed border-gold-500/70 bg-ivory-100/85">
                <svg
                  width="24"
                  height="24"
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
                className="te-display text-[15px] sm:text-[17px] font-semibold text-forest-700 leading-snug"
              >
                {product.name.te ?? "—"}
              </span>
              <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.1em] text-gold-ink">
                {t("photoPending")}
              </span>
            </div>
          )}
        </Link>

        {/* Top Bar: Status Badge & Wishlist + Quick View Buttons */}
        <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-1">
          {product.status !== "published" ? (
            <Badge variant="placeholder" className="pointer-events-auto">
              {t("draftBadge")}
            </Badge>
          ) : isOutOfStock ? (
            <Badge variant="outOfStock" className="pointer-events-auto">
              Out of Stock
            </Badge>
          ) : (
            <span />
          )}

          <div className="pointer-events-auto flex flex-col gap-1">
            <button
              type="button"
              onClick={handleWishlist}
              aria-label={
                isWishlisted
                  ? t("wishlistRemove", { name: product.name.en })
                  : t("wishlistAdd", { name: product.name.en })
              }
              aria-pressed={isWishlisted}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-ivory-100/95 border border-ivory-300 text-brown-900 transition-transform duration-200 hover:border-gold-500 active:scale-95 cursor-pointer"
            >
              <motion.span
                key={isWishlisted ? "liked" : "unliked"}
                initial={reduceMotion ? false : { scale: 0.85 }}
                animate={{ scale: isWishlisted ? [1, 1.25, 1] : 1 }}
                transition={{ duration: 0.22 }}
                className="inline-flex"
              >
                <Heart
                  className={cn(
                    "h-4 w-4 stroke-[1.6] transition-colors duration-200",
                    isWishlisted
                      ? "fill-spice-600 text-spice-600"
                      : "text-brown-900"
                  )}
                />
              </motion.span>
            </button>

            <button
              type="button"
              onClick={handleQuickView}
              aria-label={t("quickViewLabel", { name: product.name.en })}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-ivory-100/95 border border-ivory-300 text-brown-900 transition-colors hover:border-gold-500 hover:text-forest-700 cursor-pointer"
            >
              <Eye className="h-4 w-4 stroke-[1.5]" />
            </button>
          </div>
        </div>
      </div>

      {/* Product Metadata & Interactive Controls */}
      <div className="mt-3 flex flex-1 flex-col justify-between gap-2.5 px-0.5 pb-0.5">
        <div>
          <Link
            href={`/product/${product.slug}`}
            className="block group-hover:text-spice-600 transition-colors"
          >
            <h3
              lang={locale === "te" && product.name.te ? "te" : "en"}
              className={cn(
                "font-semibold text-brown-900 leading-snug group-hover:text-spice-600 transition-colors",
                locale === "te" && product.name.te
                  ? "te-display text-[16px] sm:text-[18px]"
                  : "font-display text-[15px] sm:text-[17px]"
              )}
            >
              {primaryName}
            </h3>
          </Link>
          {secondaryName && (
            <p
              lang={locale === "te" ? "en" : "te"}
              className={cn(
                "mt-0.5 text-xs sm:text-sm leading-snug",
                locale === "te"
                  ? "text-brown-700 font-sans"
                  : "te-run text-brown-700"
              )}
            >
              {secondaryName}
            </p>
          )}
        </div>

        <div className="space-y-2.5 pt-2 border-t border-ivory-300/80">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-[11px] uppercase tracking-[0.12em] font-semibold text-forest-700">
              {categoryLabel}
            </span>
            <PriceDisplay
              amountPaise={activeVariant?.pricePaise}
              isDemo={
                product.status !== "published" ||
                Boolean(activeVariant?.isDemoVariant)
              }
              demoLabel={t("draftBadge")}
              size="sm"
            />
          </div>

          {variant === "grid" && (
            <WeightSelector
              variants={product.variants}
              selectedId={activeVariant?.id ?? ""}
              onChange={setSelectedVariantId}
              compact
              ariaLabel={`${product.name.en} pack weight`}
            />
          )}

          {variant === "wishlist" ? (
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  moveWishlistToCart(
                    product,
                    `${product.name.en} moved to bag`
                  );
                }}
                className="flex-1 min-h-[44px] rounded-full bg-spice-600 px-3 text-xs font-semibold text-ivory-100 hover:bg-spice-700 cursor-pointer"
              >
                {t("moveToCart")}
              </button>
              <button
                type="button"
                onClick={handleWishlist}
                aria-label={t("wishlistRemove", { name: product.name.en })}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ivory-300 text-brown-700 hover:border-spice-600 hover:text-spice-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              disabled={
                product.status !== "published" ||
                Boolean(activeVariant?.isDemoVariant) ||
                isOutOfStock
              }
              className={cn(
                "w-full min-h-[44px] rounded-full px-3 text-xs font-semibold tracking-wide transition-colors inline-flex items-center justify-center gap-1.5",
                product.status !== "published" || isOutOfStock
                  ? "bg-ivory-300 text-brown-700 cursor-not-allowed opacity-75"
                  : justAdded
                    ? "bg-forest-700 text-ivory-100 cursor-pointer"
                    : "bg-spice-600 text-ivory-100 hover:bg-spice-700 cursor-pointer"
              )}
            >
              {product.status !== "published" ? (
                <span>Unavailable</span>
              ) : isOutOfStock ? (
                <span>Out of Stock</span>
              ) : justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5 stroke-[2]" />
                  <span>{t("added")}</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5 stroke-[2]" />
                  <span>{t("addToCart")}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
