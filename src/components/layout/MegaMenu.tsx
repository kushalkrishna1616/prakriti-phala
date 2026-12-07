"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/lib/i18n/navigation";
import type { CategoryRecord, ProductRecord } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

interface MegaMenuProps {
  open: boolean;
  products: ProductRecord[];
  categories?: CategoryRecord[];
  onClose: () => void;
}

export function MegaMenu({
  open,
  products,
  categories = [],
  onClose,
}: MegaMenuProps) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("nav");

  if (!open) return null;

  const firstCat = categories[0];
  const secondCat = categories[1];
  const firstItems = firstCat
    ? products.filter((p) => p.categorySlug === firstCat.slug)
    : products.filter((p) => p.categorySlug === "podulu");
  const secondItems = secondCat
    ? products.filter((p) => p.categorySlug === secondCat.slug)
    : products.filter((p) => p.categorySlug === "palukulu");

  return (
    <div
      role="region"
      aria-label={t("shop")}
      className="absolute left-0 right-0 top-full z-40 border-b border-ivory-300 bg-ivory-100 shadow-lift"
    >
      <div className="mx-auto grid max-w-[1320px] grid-cols-12 gap-8 px-6 py-8 lg:px-12">
        {/* Column 1: Podulu (11 items) */}
        <div className="col-span-5">
          <div className="mb-3 flex items-baseline justify-between border-b border-gold-500/40 pb-2">
            <Link
              href={firstCat ? `/shop/${firstCat.slug}` : "/shop/podulu"}
              onClick={onClose}
              className="font-display text-lg font-semibold text-forest-700 hover:text-spice-600"
            >
              {firstCat ? `${firstCat.name.en} (${firstItems.length})` : t("allPodulu")}
            </Link>
            <span lang="te" className="te-run text-sm text-brown-700">
              {firstCat?.name.te ?? "పొడులు"}
            </span>
          </div>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
            {firstItems.slice(0, 12).map((item) => (
              <li key={item.id}>
                <Link
                  href={`/product/${item.slug}`}
                  onClick={onClose}
                  className="group flex flex-col rounded-[8px] px-2 py-1.5 hover:bg-ivory-200/80"
                >
                  <span className="text-sm font-medium text-brown-900 group-hover:text-spice-600">
                    {locale === "te" && item.name.te ? item.name.te : item.name.en}
                  </span>
                  <span
                    lang={locale === "te" ? "en" : "te"}
                    className={cn(
                      "text-xs text-brown-700",
                      locale === "en" && "te-run"
                    )}
                  >
                    {locale === "te" ? item.name.en : item.name.te}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 2: Palukulu (6 items) */}
        <div className="col-span-4">
          <div className="mb-3 flex items-baseline justify-between border-b border-gold-500/40 pb-2">
            <Link
              href={secondCat ? `/shop/${secondCat.slug}` : "/shop/palukulu"}
              onClick={onClose}
              className="font-display text-lg font-semibold text-forest-700 hover:text-spice-600"
            >
              {secondCat ? `${secondCat.name.en} (${secondItems.length})` : t("allPalukulu")}
            </Link>
            <span lang="te" className="te-run text-sm text-brown-700">
              {secondCat?.name.te ?? "పలుకులు"}
            </span>
          </div>
          <ul className="space-y-1.5">
            {secondItems.slice(0, 8).map((item) => (
              <li key={item.id}>
                <Link
                  href={`/product/${item.slug}`}
                  onClick={onClose}
                  className="group flex flex-col rounded-[8px] px-2 py-1.5 hover:bg-ivory-200/80"
                >
                  <span className="text-sm font-medium text-brown-900 group-hover:text-spice-600">
                    {locale === "te" && item.name.te ? item.name.te : item.name.en}
                  </span>
                  <span
                    className={cn(
                      "text-xs",
                      item.name.te === null
                        ? "text-gold-ink italic"
                        : "text-brown-700 te-run"
                    )}
                  >
                    {locale === "te" && item.name.te
                      ? item.name.en
                      : item.name.te ?? "[Telugu spelling to confirm]"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Editorial Preview Card */}
        <div className="col-span-3 flex flex-col justify-between rounded-[14px] border border-dashed border-gold-500/70 bg-ivory-200/75 p-5">
          <div>
            <Badge variant="placeholder">{t("featuredInMenu")}</Badge>
            <Link
              href="/product/munaga-podi"
              onClick={onClose}
              className="mt-3 block hover:text-spice-600"
            >
              <p className="font-display text-lg font-semibold text-brown-900">
                Munaga Podi
              </p>
              <p lang="te" className="te-display text-base text-forest-700">
                మునగ పొడి
              </p>
            </Link>
            <p className="mt-2 text-xs leading-relaxed text-brown-700">
              {t("featuredMenuCaption")}
            </p>
          </div>
          <Link
            href="/shop"
            onClick={onClose}
            className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest-700 hover:text-spice-600"
          >
            <span>{t("allProducts")}</span>
            <ArrowRight className="h-3.5 w-3.5 stroke-[1.75]" />
          </Link>
        </div>
      </div>
    </div>
  );
}
