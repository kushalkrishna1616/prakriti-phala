"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { Link } from "@/lib/i18n/navigation";
import type { CategoryRecord, ProductRecord } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

interface CategoryShowcaseProps {
  categories: CategoryRecord[];
  products: ProductRecord[];
}

export function CategoryShowcase({
  categories,
  products,
}: CategoryShowcaseProps) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("categories");

  return (
    <section
      id="categories"
      aria-labelledby="categories-heading"
      className="paper-grain bg-ivory-100 py-16 sm:py-22 lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12">
        {/* Section Header */}
        <div className="max-w-[60ch] space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
            {t("eyebrow")}
          </p>
          <h2
            id="categories-heading"
            className="font-display text-[30px] sm:text-[38px] lg:text-[44px] font-medium leading-tight text-brown-900"
          >
            {t("title")}
          </h2>
          <p className="text-base text-brown-700 leading-relaxed">
            {t("subtitle")}
          </p>
        </div>

        {/* Two Oversized Editorial Category Tiles (Data-Driven from categories collection) */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {categories.map((cat) => {
            const isPodulu = cat.slug === "podulu";
            return (
              <Link
                key={cat.id}
                href={`/shop/${cat.slug}`}
                className="group relative flex flex-col overflow-hidden rounded-[14px] border border-ivory-300 bg-ivory-200 transition-all duration-300 hover:border-gold-500 hover:shadow-lift"
              >
                {/* 4:5 Editorial Still-Life Placeholder */}
                <div
                  className={cn(
                    "relative aspect-[4/3] sm:aspect-[4/4] lg:aspect-[5/4] w-full overflow-hidden p-6 sm:p-8 flex flex-col justify-between",
                    isPodulu ? "bg-forest-800 text-ivory-100" : "bg-ivory-200 text-brown-900"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 relative z-10">
                    <Badge variant={isPodulu ? "placeholderDark" : "forest"}>
                      {cat.image ? cat.name.en : t("eyebrow")}
                    </Badge>
                    <span
                      className={cn(
                        "text-xs font-semibold uppercase tracking-[0.12em]",
                        isPodulu ? "text-ivory-200/80" : "text-brown-700"
                      )}
                    >
                      {t("productCount", { count: cat.productCount })}
                    </span>
                  </div>

                  {/* Uploaded Category Image OR Editorial Line Motif */}
                  <div className="my-auto flex items-center justify-center py-4 transition-transform duration-300 group-hover:scale-[1.03]">
                    {cat.image ? (
                      <div className="relative h-48 w-full overflow-hidden rounded-[10px] border border-gold-500/30">
                        <OptimizedImage
                          src={cat.image}
                          alt={cat.name.en}
                          fill
                          sizes="(max-width: 768px) 92vw, 45vw"
                          className="object-cover"
                        />
                      </div>
                    ) : isPodulu ? (
                      <svg
                        viewBox="0 0 220 130"
                        fill="none"
                        className="w-52 h-auto"
                        aria-hidden="true"
                      >
                        <circle cx="64" cy="70" r="34" stroke="#B88A44" strokeWidth="1.4" />
                        <circle cx="64" cy="70" r="24" stroke="#F7F2E5" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="2 3" />
                        <circle cx="136" cy="54" r="26" stroke="#B88A44" strokeWidth="1.4" />
                        <circle cx="164" cy="88" r="22" stroke="#F7F2E5" strokeOpacity="0.65" strokeWidth="1.4" />
                        <path d="M98 98L142 80" stroke="#B88A44" strokeWidth="1.6" strokeLinecap="round" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 220 130"
                        fill="none"
                        className="w-52 h-auto"
                        aria-hidden="true"
                      >
                        <ellipse cx="110" cy="68" rx="76" ry="38" stroke="#345237" strokeWidth="1.5" />
                        <ellipse cx="110" cy="68" rx="60" ry="26" stroke="#B88A44" strokeWidth="1" strokeDasharray="3 4" />
                        <path d="M74 68C86 52 106 54 114 68C102 78 84 78 74 68Z" stroke="#345237" strokeWidth="1.3" />
                        <path d="M122 64C132 52 146 56 150 68C140 76 128 74 122 64Z" stroke="#7A5726" strokeWidth="1.3" />
                      </svg>
                    )}
                  </div>

                  {/* Telugu-first display label + English beneath + extending gold-hairline arrow */}
                  <div className="flex items-end justify-between gap-4 border-t border-gold-500/35 pt-4">
                    <div>
                      <p
                        lang="te"
                        className={cn(
                          "te-display text-3xl sm:text-4xl font-semibold leading-tight",
                          isPodulu ? "text-ivory-100" : "text-forest-700"
                        )}
                      >
                        {cat.name.te}
                      </p>
                      <p
                        className={cn(
                          "mt-1 font-display text-lg font-medium",
                          isPodulu ? "text-ivory-200/90" : "text-brown-900"
                        )}
                      >
                        {cat.name.en}
                      </p>
                    </div>

                    <span
                      className={cn(
                        "inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]",
                        isPodulu ? "text-ivory-100" : "text-forest-700"
                      )}
                    >
                      <span>{t("explore")}</span>
                      <span
                        className="inline-block h-px w-6 bg-gold-500 transition-all duration-300 group-hover:w-10"
                        aria-hidden="true"
                      />
                      <ArrowRight className="h-4 w-4 text-gold-500 stroke-[1.5]" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Horizontally scrolling chip row of all 17 products for direct jumps */}
        <div className="mt-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-brown-700">
            {t("allChipsLabel")}
          </p>
          <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-2">
            {products.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-ivory-300 bg-ivory-100 px-4 text-sm font-medium text-brown-900 transition-colors hover:border-gold-500 hover:bg-ivory-200"
              >
                <span>
                  {locale === "te" && item.name.te ? item.name.te : item.name.en}
                </span>
                {locale === "en" && item.name.te && (
                  <span lang="te" className="te-run text-xs text-brown-700">
                    {item.name.te}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
