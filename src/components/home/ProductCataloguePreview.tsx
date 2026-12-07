"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { LeafDivider } from "@/components/brand/Ornaments";
import { ProductCard } from "@/components/product/ProductCard";
import { Chip } from "@/components/ui/chip";
import type {
  CategoryRecord,
  CategorySlug,
  ProductRecord,
} from "@/lib/catalog/types";

interface ProductCataloguePreviewProps {
  featuredProducts: ProductRecord[];
  allProducts: ProductRecord[];
  categories?: CategoryRecord[];
}

export function ProductCataloguePreview({
  featuredProducts,
  allProducts,
  categories = [],
}: ProductCataloguePreviewProps) {
  const t = useTranslations("catalogue");
  const [selectedCategory, setSelectedCategory] = React.useState<
    "all" | CategorySlug
  >("all");

  const filteredProducts = React.useMemo(() => {
    if (selectedCategory === "all") return allProducts;
    return allProducts.filter((p) => p.categorySlug === selectedCategory);
  }, [allProducts, selectedCategory]);

  return (
    <section
      id="catalogue-preview"
      aria-labelledby="featured-heading"
      className="bg-ivory-100 pb-16 sm:pb-24 lg:pb-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12">
        <LeafDivider className="mb-14" />

        {/* Featured 4-card Showcase */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
              {t("featuredEyebrow")}
            </p>
            <h2
              id="featured-heading"
              className="mt-1.5 flex flex-wrap items-baseline gap-3 font-display text-[30px] sm:text-[38px] lg:text-[44px] font-medium text-brown-900 leading-tight"
            >
              <span>{t("featuredTitle")}</span>
              <span lang="te" className="te-display text-2xl sm:text-3xl text-forest-700">
                {t("featuredTelugu")}
              </span>
            </h2>
          </div>
          <p className="text-xs text-brown-700 max-w-[38ch]">
            {t("draftNote")}
          </p>
        </div>

        {/* Responsive Grid: 2-col mobile, 3-col tablet, 4-col desktop */}
        {featuredProducts.length === 0 ? (
          <div className="mt-8 rounded-[14px] border border-ivory-300 bg-ivory-200/60 p-8 text-center text-sm text-brown-700">
            Catalogue launching soon — published products will appear here once verified.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Complete 17-Product Preview Catalogue */}
        <div id="catalogue-podulu" className="mt-20 pt-12 border-t border-ivory-300">
          <div
            id="catalogue-palukulu"
            className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
          >
            <div className="max-w-[62ch] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
                {t("allEyebrow")}
              </p>
              <h2 className="font-display text-[28px] sm:text-[34px] lg:text-[40px] font-medium text-brown-900 leading-tight">
                {t("allTitle")}
              </h2>
              <p className="text-sm sm:text-base text-brown-700 leading-relaxed">
                {t("allSubtitle")}
              </p>
            </div>

            {/* Category Filter Chips (Dynamic from Categories collection) */}
            <div
              role="group"
              aria-label="Filter preview catalogue by category"
              className="flex flex-wrap items-center gap-2"
            >
              <Chip
                selected={selectedCategory === "all"}
                onClick={() => setSelectedCategory("all")}
              >
                All ({allProducts.length})
              </Chip>
              {categories.map((cat) => (
                <Chip
                  key={cat.id}
                  selected={selectedCategory === cat.slug}
                  onClick={() => setSelectedCategory(cat.slug)}
                >
                  {cat.name.en} ({allProducts.filter((p) => p.categorySlug === cat.slug).length})
                </Chip>
              ))}
            </div>
          </div>

          {/* 4-col Desktop, 3-col Tablet, 2-col Mobile */}
          {filteredProducts.length === 0 ? (
            <div className="mt-8 rounded-[14px] border border-ivory-300 bg-ivory-200/60 p-8 text-center text-sm text-brown-700">
              No published products match this view yet. Draft records appear in local development only.
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
