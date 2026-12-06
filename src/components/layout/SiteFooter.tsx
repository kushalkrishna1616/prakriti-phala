"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { PrakritiLogo } from "@/components/brand/PrakritiLogo";
import { LanguageToggle } from "@/components/layout/LanguageToggle";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Link } from "@/lib/i18n/navigation";

export function SiteFooter() {
  const t = useTranslations("footer");
  const tNav = useTranslations("nav");
  const { reduceMotion, toggleReduceMotion } = useStorePreview();
  const year = 2026;

  return (
    <footer className="dark-surface bg-forest-800 text-ivory-100 border-t border-gold-500/25 pb-20 sm:pb-10">
      <div className="mx-auto max-w-[1320px] px-4 py-14 sm:px-8 xl:px-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Logo + Placeholder Description + Social Placeholders */}
          <div className="lg:col-span-4 space-y-4">
            <PrakritiLogo tone="ivoryOnForest" />
            <p className="max-w-sm text-sm leading-relaxed text-ivory-200/85">
              {t("description")}
            </p>
            <p className="inline-block rounded-full border border-dashed border-gold-500/60 px-3 py-1 text-xs text-ivory-200/85">
              {t("socialNote")}
            </p>
          </div>

          {/* Column 2: Shop */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ivory-200/75">
              {t("shopHeading")}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/shop/podulu" className="hover:text-ivory-200 underline-offset-4 hover:underline">
                  {tNav("podulu")}
                </Link>
              </li>
              <li>
                <Link href="/shop/palukulu" className="hover:text-ivory-200 underline-offset-4 hover:underline">
                  {tNav("palukulu")}
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-ivory-200 underline-offset-4 hover:underline">
                  {t("allProducts")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Help */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ivory-200/75">
              {t("helpHeading")}
            </h2>
            <ul className="space-y-2 text-sm text-ivory-200/90">
              <li>
                <a href="#faq" className="hover:text-ivory-100 underline-offset-4 hover:underline">
                  {tNav("faq")}
                </a>
              </li>
              <li>{t("trackOrder")}</li>
              <li>{t("shipping")}</li>
              <li>{t("returns")}</li>
              <li>{t("contact")}</li>
            </ul>
          </div>

          {/* Column 4: Company & Controls */}
          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ivory-200/75">
              {t("companyHeading")}
            </h2>
            <ul className="space-y-2 text-sm text-ivory-200/90">
              <li>
                <a href="#our-story" className="hover:text-ivory-100 underline-offset-4 hover:underline">
                  {tNav("ourStory")}
                </a>
              </li>
              <li>{t("terms")}</li>
              <li>{t("privacy")}</li>
              <li>{t("refundPolicy")}</li>
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <LanguageToggle dark />
              <button
                type="button"
                onClick={toggleReduceMotion}
                aria-pressed={reduceMotion}
                className="min-h-[44px] rounded-full border border-ivory-100/35 px-4 text-xs font-medium text-ivory-100 hover:bg-forest-700 cursor-pointer"
              >
                {t("reduceMotion")}:{" "}
                <span className="font-semibold">
                  {reduceMotion ? t("reduceMotionOn") : t("reduceMotionOff")}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Legal / Compliance Placeholders */}
        <div className="mt-12 border-t border-gold-500/25 pt-6 flex flex-col gap-3 text-xs text-ivory-200/80 md:flex-row md:items-center md:justify-between">
          <p className="leading-relaxed">
            {t("copyright", { year })} · {t("fssai")} · {t("gstin")} ·{" "}
            {t("address")}
          </p>
          <p className="text-ivory-200/75">
            {t("paymentsLabel")}{" "}
            <span className="font-medium text-ivory-100">{t("paymentMethods")}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
