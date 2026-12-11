"use client";

import * as React from "react";
import {
  Check,
  ChevronRight,
  Heart,
  ShieldAlert,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { PincodeChecker } from "@/components/commerce/PincodeChecker";
import { PlaceholderCard } from "@/components/product/PlaceholderCard";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGallery } from "@/components/product/ProductGallery";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import { StockBadge } from "@/components/product/StockBadge";
import { WeightSelector } from "@/components/product/WeightSelector";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { getDefaultVariant, getVariantById } from "@/lib/catalog/pricing";
import { Link } from "@/lib/i18n/navigation";
import type { ProductRecord } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

interface ProductDetailViewProps {
  product: ProductRecord;
  relatedProducts: ProductRecord[];
}

export function ProductDetailView({
  product,
  relatedProducts,
}: ProductDetailViewProps) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("pdp");
  const tCat = useTranslations("catalogue");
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
  const [justAdded, setJustAdded] = React.useState(false);

  const activeVariant = getVariantById(product, selectedVariantId);
  const isWishlisted = wishlistIds.includes(product.id);

  const primaryName =
    locale === "te" && product.name.te ? product.name.te : product.name.en;
  const secondaryName =
    locale === "te" && product.name.te
      ? product.name.en
      : product.name.te ?? null;

  const matchedCat = catalogCategories.find(
    (c) => c.slug === product.categorySlug
  );
  const categoryName = matchedCat
    ? locale === "te" && matchedCat.name.te
      ? `${matchedCat.name.te} · ${matchedCat.name.en}`
      : matchedCat.name.en
    : product.categorySlug;

  const handleAddToCart = () => {
    if (!activeVariant) return;
    addToCartPreview(
      product,
      `${product.name.en} (${activeVariant.label}) added to bag`,
      activeVariant.id,
      quantity
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
    if (window.innerWidth >= 1024) {
      setCartOpen(true);
    }
  };

  return (
    <div className="bg-ivory-100 pb-24 sm:pb-16">
      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-8 lg:py-12 xl:px-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-brown-700"
        >
          <Link href="/" className="hover:text-spice-600">
            {t("home")}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href="/shop" className="hover:text-spice-600">
            {t("shop")}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link
            href={`/shop/${product.categorySlug}`}
            className="hover:text-spice-600"
          >
            {categoryName}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-medium text-brown-900">{product.name.en}</span>
        </nav>

        {/* Main 12-Col Layout: Gallery Left (7 cols, sticky) + Purchase Panel Right (5 cols) */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="lg:sticky lg:top-24">
              <ProductGallery product={product} />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3 border-b border-ivory-300 pb-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
                  {categoryName}
                </span>
                <StockBadge
                  stock={activeVariant?.stock ?? null}
                  isDraft={product.status !== "published"}
                />
              </div>

              <div>
                <h1
                  lang={locale === "te" && product.name.te ? "te" : "en"}
                  className={cn(
                    "font-semibold text-brown-900 leading-tight",
                    locale === "te" && product.name.te
                      ? "te-display text-3xl sm:text-4xl"
                      : "font-display text-3xl sm:text-4xl"
                  )}
                >
                  {primaryName}
                </h1>
                {secondaryName && (
                  <p
                    lang={locale === "te" ? "en" : "te"}
                    className={cn(
                      "mt-1 text-lg",
                      locale === "te"
                        ? "text-brown-700"
                        : "te-display text-forest-700"
                    )}
                  >
                    {secondaryName}
                  </p>
                )}
              </div>

              <div className="pt-1 space-y-1">
                <PriceDisplay
                  amountPaise={activeVariant?.pricePaise}
                  isDemo={
                    product.status !== "published" ||
                    Boolean(activeVariant?.isDemoVariant)
                  }
                  demoLabel={tCat("draftBadge")}
                  size="lg"
                />
                <p className="text-xs text-brown-700">{t("gstPlaceholder")}</p>
              </div>
            </div>

            {/* Weight Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brown-700">
                  {t("weightLabel")}
                </span>
                {activeVariant?.sku && (
                  <span className="text-xs text-brown-700">
                    SKU: {activeVariant.sku}
                  </span>
                )}
              </div>
              <WeightSelector
                variants={product.variants}
                selectedId={activeVariant?.id ?? ""}
                onChange={setSelectedVariantId}
                ariaLabel={t("weightLabel")}
              />
            </div>

            {/* Quantity & Primary Actions */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <QuantityStepper
                  value={quantity}
                  onChange={setQuantity}
                  label={t("quantityLabel")}
                />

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
                  onClick={handleAddToCart}
                  className="flex-1 min-w-[180px]"
                >
                  {product.status !== "published" ? (
                    <span>Draft Preview Only</span>
                  ) : activeVariant !== null &&
                    typeof activeVariant.stock === "number" &&
                    activeVariant.stock <= 0 ? (
                    <span>Out of Stock</span>
                  ) : justAdded ? (
                    <>
                      <Check className="h-4 w-4 stroke-[2]" />
                      <span>{tCat("added")}</span>
                    </>
                  ) : (
                    <span>{tCat("addToCart")}</span>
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
                      ? tCat("wishlistRemove", { name: product.name.en })
                      : tCat("wishlistAdd", { name: product.name.en })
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
            </div>

            {/* Pincode Delivery Serviceability Check (KA, TN & AP) */}
            <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/70 p-4 space-y-2.5">
              <PincodeChecker />
            </div>

            {/* Compliance Notice (shown only when compliance review is pending) */}
            {!product.compliance.reviewed && (
              <div className="rounded-[14px] border border-dashed border-gold-500 bg-ivory-200/80 p-4 text-xs text-brown-700 flex items-start gap-3 leading-relaxed">
                <ShieldAlert className="h-4 w-4 shrink-0 text-gold-ink mt-0.5 stroke-[1.5]" />
                <p>{t("complianceBanner")}</p>
              </div>
            )}

            {/* Product Details Accordion (displays real verified MongoDB content or honest fallback) */}
            <Accordion
              type="multiple"
              defaultValue={["description", "ingredients"]}
              className="border-t border-gold-500/45"
            >
              <AccordionItem value="description">
                <AccordionTrigger>{t("accDescription")}</AccordionTrigger>
                <AccordionContent>
                  {product.content.description?.en ? (
                    <p className="text-sm leading-relaxed text-brown-800 whitespace-pre-line">
                      {locale === "te" && product.content.description.te
                        ? product.content.description.te
                        : product.content.description.en}
                    </p>
                  ) : (
                    <PlaceholderCard
                      label={t("accDescription")}
                      hint={t("placeholderDescription")}
                    />
                  )}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="ingredients">
                <AccordionTrigger>{t("accIngredients")}</AccordionTrigger>
                <AccordionContent className="space-y-3">
                  {product.content.ingredients?.en ? (
                    <p className="text-sm leading-relaxed text-brown-800 whitespace-pre-line">
                      {locale === "te" && product.content.ingredients.te
                        ? product.content.ingredients.te
                        : product.content.ingredients.en}
                    </p>
                  ) : (
                    <PlaceholderCard
                      label={t("accIngredients")}
                      hint={t("placeholderIngredients")}
                    />
                  )}
                  {product.content.allergens?.en ? (
                    <p className="text-xs leading-relaxed text-brown-700">
                      <strong>{locale === "te" ? "అలెర్జీ సమాచారం:" : "Allergens:"}</strong>{" "}
                      {locale === "te" && product.content.allergens.te
                        ? product.content.allergens.te
                        : product.content.allergens.en}
                    </p>
                  ) : (
                    <PlaceholderCard
                      label="Allergen Notice"
                      hint={t("placeholderAllergens")}
                    />
                  )}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="storage">
                <AccordionTrigger>{t("accStorage")}</AccordionTrigger>
                <AccordionContent className="space-y-3">
                  {product.content.storage?.en ? (
                    <p className="text-sm leading-relaxed text-brown-800">
                      {locale === "te" && product.content.storage.te
                        ? product.content.storage.te
                        : product.content.storage.en}
                    </p>
                  ) : (
                    <PlaceholderCard
                      label="Storage Guidance"
                      hint={t("placeholderStorage")}
                    />
                  )}
                  {product.content.shelfLife?.en ? (
                    <p className="text-xs leading-relaxed text-brown-700">
                      <strong>{locale === "te" ? "నిల్వ కాలం:" : "Shelf Life:"}</strong>{" "}
                      {locale === "te" && product.content.shelfLife.te
                        ? product.content.shelfLife.te
                        : product.content.shelfLife.en}
                    </p>
                  ) : (
                    <PlaceholderCard
                      label="Shelf Life"
                      hint={t("placeholderShelfLife")}
                    />
                  )}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="nutrition">
                <AccordionTrigger>{t("accNutritionFssai")}</AccordionTrigger>
                <AccordionContent className="space-y-3">
                  {product.content.nutrition?.en ? (
                    <p className="text-sm leading-relaxed text-brown-800 whitespace-pre-line">
                      {locale === "te" && product.content.nutrition.te
                        ? product.content.nutrition.te
                        : product.content.nutrition.en}
                    </p>
                  ) : (
                    <PlaceholderCard
                      label="Nutrition Information"
                      hint={t("placeholderNutrition")}
                    />
                  )}
                  {product.content.packagingNotes?.en || product.compliance.licenceRef ? (
                    <div className="space-y-1 text-xs leading-relaxed text-brown-700">
                      {product.content.packagingNotes?.en && (
                        <p>
                          {locale === "te" && product.content.packagingNotes.te
                            ? product.content.packagingNotes.te
                            : product.content.packagingNotes.en}
                        </p>
                      )}
                      {product.compliance.licenceRef && (
                        <p>Licence Ref: {product.compliance.licenceRef}</p>
                      )}
                    </div>
                  ) : (
                    <PlaceholderCard
                      label="Packaging & Licence Details"
                      hint={t("placeholderFssai")}
                    />
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>

        {/* Related Products (4 cards from same category) */}
        {relatedProducts.length > 0 && (
          <section
            aria-labelledby="related-heading"
            className="mt-16 border-t border-ivory-300 pt-12"
          >
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
                  {t("relatedEyebrow")}
                </p>
                <h2
                  id="related-heading"
                  className="mt-1 font-display text-2xl sm:text-3xl font-medium text-brown-900"
                >
                  {t("relatedTitle")}
                </h2>
              </div>
              <Link
                href={`/shop/${product.categorySlug}`}
                className="text-sm font-semibold text-forest-700 hover:text-spice-600"
              >
                {t("viewCategory")}
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Purchase Bar (<640px) */}
      <div className="fixed inset-x-0 bottom-14 z-30 border-t border-ivory-300 bg-ivory-100/95 px-4 py-2.5 backdrop-blur-sm sm:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-brown-700 truncate">
              {activeVariant?.label ?? "Draft"} · {product.name.en}
            </p>
            <PriceDisplay amountPaise={activeVariant?.pricePaise} size="sm" />
          </div>
          <Button
            type="button"
            variant="primary"
            onClick={handleAddToCart}
            className="shrink-0 px-5"
          >
            {justAdded ? tCat("added") : tCat("addToCart")}
          </Button>
        </div>
      </div>
    </div>
  );
}
