"use client";

import * as React from "react";
import { Filter, Search, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { ProductCard } from "@/components/product/ProductCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { getStartingDemoPricePaise } from "@/lib/catalog/pricing";
import { Link } from "@/lib/i18n/navigation";
import type {
  CatalogFilterFacets,
  CatalogSortOption,
  CategorySlug,
  ProductRecord,
} from "@/lib/catalog/types";

type PriceBand = "all" | "under-180" | "180-210" | "above-210";

interface CatalogBrowserProps {
  products: ProductRecord[];
  facets: CatalogFilterFacets;
  lockedCategory?: CategorySlug;
  initialQuery?: string;
  headingEn: string;
  headingTe: string;
  introText: string;
}

export function CatalogBrowser({
  products,
  facets,
  lockedCategory,
  initialQuery = "",
  headingEn,
  headingTe,
  introText,
}: CatalogBrowserProps) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("shopPage");

  const [query, setQuery] = React.useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = React.useState<
    "all" | CategorySlug
  >(lockedCategory ?? "all");
  const [selectedWeight, setSelectedWeight] = React.useState<number | "all">(
    "all"
  );
  const [priceBand, setPriceBand] = React.useState<PriceBand>("all");
  const [sort, setSort] = React.useState<CatalogSortOption>("featured");
  const [mobileFilterOpen, setMobileFilterOpen] = React.useState(false);

  const effectiveCategory = lockedCategory ?? selectedCategory;

  const filteredProducts = React.useMemo(() => {
    const q = query.trim().toLowerCase();

    const matched = products.filter((item) => {
      if (
        effectiveCategory !== "all" &&
        item.categorySlug !== effectiveCategory
      ) {
        return false;
      }

      if (
        selectedWeight !== "all" &&
        !item.variants.some((v) => v.active && v.grams === selectedWeight)
      ) {
        return false;
      }

      const startPrice = getStartingDemoPricePaise(item);
      if (priceBand === "under-180") {
        if (startPrice === null || startPrice >= 18000) return false;
      } else if (priceBand === "180-210") {
        if (startPrice === null || startPrice < 18000 || startPrice > 21000)
          return false;
      } else if (priceBand === "above-210") {
        if (startPrice === null || startPrice <= 21000) return false;
      }

      if (q) {
        const hit =
          item.name.en.toLowerCase().includes(q) ||
          (item.name.te?.toLowerCase().includes(q) ?? false) ||
          item.slug.toLowerCase().includes(q) ||
          item.categorySlug.toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });

    return [...matched].sort((a, b) => {
      if (sort === "price-asc") {
        const pa = getStartingDemoPricePaise(a) ?? Number.MAX_SAFE_INTEGER;
        const pb = getStartingDemoPricePaise(b) ?? Number.MAX_SAFE_INTEGER;
        return pa - pb || a.sortOrder - b.sortOrder;
      }
      if (sort === "price-desc") {
        const pa = getStartingDemoPricePaise(a) ?? 0;
        const pb = getStartingDemoPricePaise(b) ?? 0;
        return pb - pa || a.sortOrder - b.sortOrder;
      }
      if (sort === "name-asc") {
        return a.name.en.localeCompare(b.name.en);
      }
      if (sort === "newest") {
        return b.sortOrder - a.sortOrder;
      }
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
  }, [
    products,
    effectiveCategory,
    selectedWeight,
    priceBand,
    query,
    sort,
  ]);

  const hasActiveFilters =
    (!lockedCategory && selectedCategory !== "all") ||
    selectedWeight !== "all" ||
    priceBand !== "all" ||
    query.trim().length > 0;

  const clearFilters = () => {
    setQuery("");
    if (!lockedCategory) setSelectedCategory("all");
    setSelectedWeight("all");
    setPriceBand("all");
    setSort("featured");
  };

  const renderFiltersBody = () => (
    <div className="space-y-6">
      {!lockedCategory && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brown-700">
            {t("filterCategory")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Chip
              selected={selectedCategory === "all"}
              onClick={() => setSelectedCategory("all")}
            >
              {t("allCategories")}
            </Chip>
            {facets.categories.map((cat) => (
              <Chip
                key={cat.id}
                selected={selectedCategory === cat.slug}
                onClick={() => setSelectedCategory(cat.slug)}
              >
                {locale === "te" && cat.name.te ? cat.name.te : cat.name.en} (
                {cat.productCount})
              </Chip>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brown-700">
          {t("filterWeight")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Chip
            selected={selectedWeight === "all"}
            onClick={() => setSelectedWeight("all")}
          >
            {t("anyWeight")}
          </Chip>
          {facets.weightsGrams.map((grams) => (
            <Chip
              key={grams}
              selected={selectedWeight === grams}
              onClick={() => setSelectedWeight(grams)}
            >
              {grams}g
            </Chip>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brown-700">
          {t("filterPrice")}
        </p>
        <div className="flex flex-col items-start gap-2">
          <Chip
            selected={priceBand === "all"}
            onClick={() => setPriceBand("all")}
          >
            {t("anyPrice")}
          </Chip>
          <Chip
            selected={priceBand === "under-180"}
            onClick={() => setPriceBand("under-180")}
          >
            {t("priceUnder180")}
          </Chip>
          <Chip
            selected={priceBand === "180-210"}
            onClick={() => setPriceBand("180-210")}
          >
            {t("price180To210")}
          </Chip>
          <Chip
            selected={priceBand === "above-210"}
            onClick={() => setPriceBand("above-210")}
          >
            {t("priceAbove210")}
          </Chip>
        </div>
      </div>

      {hasActiveFilters && (
        <Button
          type="button"
          variant="secondary"
          onClick={clearFilters}
          className="w-full"
        >
          {t("clearFilters")}
        </Button>
      )}
    </div>
  );

  return (
    <div className="bg-ivory-100 py-10 sm:py-14">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12">
        {/* Page Header */}
        <div className="border-b border-ivory-300 pb-8 space-y-3">
          <Badge variant="placeholder">{t("draftBanner")}</Badge>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-medium text-brown-900">
              {locale === "te" ? headingTe : headingEn}
            </h1>
            <span
              lang={locale === "te" ? "en" : "te"}
              className={
                locale === "te"
                  ? "font-display text-xl text-brown-700"
                  : "te-display text-2xl sm:text-3xl text-forest-700"
              }
            >
              {locale === "te" ? headingEn : headingTe}
            </span>
          </div>
          <p className="max-w-[66ch] text-sm sm:text-base text-brown-700 leading-relaxed">
            {introText}
          </p>
        </div>

        {/* Search + Mobile Filter Trigger + Sort Bar */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brown-700 stroke-[1.5]"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="pl-10 pr-10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t("clearSearch")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full text-brown-700 hover:bg-ivory-300/60 cursor-pointer"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex lg:hidden min-h-[44px] items-center gap-2 rounded-full border border-forest-700 px-4 text-sm font-medium text-forest-700 hover:bg-forest-100 cursor-pointer"
            >
              <Filter className="h-4 w-4 stroke-[1.5]" />
              <span>{t("filtersBtn")}</span>
            </button>

            <label className="inline-flex items-center gap-2 text-sm text-brown-700">
              <span className="font-medium whitespace-nowrap">
                {t("sortLabel")}:
              </span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as CatalogSortOption)}
                aria-label={t("sortLabel")}
                className="h-11 rounded-[8px] border border-ivory-300 bg-ivory-200 px-3 text-sm font-medium text-brown-900 focus:outline-none focus:ring-2 focus:ring-gold-ink"
              >
                <option value="featured">{t("sortFeatured")}</option>
                <option value="price-asc">{t("sortPriceAsc")}</option>
                <option value="price-desc">{t("sortPriceDesc")}</option>
                <option value="name-asc">{t("sortNameAsc")}</option>
                <option value="newest">{t("sortNewest")}</option>
              </select>
            </label>
          </div>
        </div>

        {/* Main Body: Desktop Left Rail (280px) + 4/3/2 Product Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-[14px] border border-ivory-300 bg-ivory-200/55 p-5">
              <h2 className="mb-4 font-display text-lg font-semibold text-brown-900">
                {t("filtersHeading")}
              </h2>
              {renderFiltersBody()}
            </div>
          </aside>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-brown-700">
              <span>
                {t("showingCount", { count: filteredProducts.length })}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="font-semibold text-spice-600 hover:underline cursor-pointer"
                >
                  {t("clearFilters")}
                </button>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/60 p-10 text-center space-y-4">
                <p
                  lang="te"
                  className="te-display text-2xl font-semibold text-forest-700"
                >
                  {t("emptyTitleTe")}
                </p>
                <h2 className="font-display text-xl font-medium text-brown-900">
                  {t("emptyTitleEn")}
                </h2>
                <p className="mx-auto max-w-[44ch] text-sm text-brown-700">
                  {t("emptyBody")}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button type="button" variant="primary" onClick={clearFilters}>
                    {t("clearFilters")}
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/shop/podulu">Podulu (11)</Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/shop/palukulu">Palukulu (6)</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-5">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Filter Drawer */}
      <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
        <SheetContent side="right" closeLabel={t("closeFilters")} className="p-6">
          <SheetTitle className="font-display text-xl font-semibold text-brown-900">
            {t("filtersHeading")}
          </SheetTitle>
          <SheetDescription className="mt-1 text-xs text-brown-700">
            {t("filtersSubtitle")}
          </SheetDescription>
          <div className="mt-6 flex-1 overflow-y-auto pr-1">
            {renderFiltersBody()}
          </div>
          <div className="mt-6 border-t border-ivory-300 pt-4">
            <Button
              type="button"
              variant="primary"
              onClick={() => setMobileFilterOpen(false)}
              className="w-full"
            >
              {t("applyFilters", { count: filteredProducts.length })}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
