"use client";

import * as React from "react";
import { ShoppingBag, SkipForward } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { TornPaperEdge } from "@/components/brand/Ornaments";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import type { ProductRecord } from "@/lib/catalog/types";

/**
 * Spec Section 3.4 & Section 7:
 * Reserved stage for the Phase 3 GSAP ScrollTrigger Pour Scroll animation.
 * Includes the required Skip to products link and persistent docked mini-cart
 * button, while keeping the full scrubbed animation deferred to Phase 3.
 */
export function PourScrollReservation({
  featuredPourProduct,
}: {
  featuredPourProduct: ProductRecord | null;
}) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("pour");
  const { cartCount, setCartOpen, addToCartPreview } = useStorePreview();

  const productEn = featuredPourProduct?.name.en ?? t("sampleProductEn");
  const productTe = featuredPourProduct?.name.te ?? t("sampleProductTe");

  return (
    <section
      id="pour-scroll-stage"
      aria-labelledby="pour-stage-heading"
      className="relative bg-forest-800 text-ivory-100"
    >
      {/* Top Bar inside Pour Stage: Skip to products + Docked mini-cart */}
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 pt-6 sm:px-8 xl:px-12">
        <a
          href="#categories"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-ivory-100/30 bg-forest-700/70 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-ivory-100 hover:bg-forest-700"
        >
          <SkipForward className="h-3.5 w-3.5 stroke-[1.75]" />
          <span>{t("skip")}</span>
        </a>

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gold-500/50 bg-ivory-100 px-4 text-xs font-semibold text-brown-900 hover:bg-ivory-200 cursor-pointer"
        >
          <ShoppingBag className="h-4 w-4 stroke-[1.5] text-forest-700" />
          <span>
            {cartCount} {cartCount === 1 ? "item" : "items"}
          </span>
        </button>
      </div>

      {/* Forest-to-Ivory Reserved Architectural Stage */}
      <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-8 lg:py-16 xl:px-12">
        <div className="paper-grain rounded-[14px] border border-gold-500/40 bg-ivory-100 text-brown-900 p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left: Static Composed Pour Blueprint (Jar Tilted + Bowl + Lid) */}
            <div className="lg:col-span-7">
              <div className="relative rounded-[14px] border border-dashed border-gold-500/70 bg-ivory-200/70 p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="placeholder">{t("stageLabel")}</Badge>
                  <span className="text-[11px] uppercase tracking-[0.12em] text-brown-700">
                    Beats 1–5 Blueprint
                  </span>
                </div>

                {/* Composed static illustration matching Spec 7.2 / 7.7 */}
                <div className="my-6 flex items-center justify-center">
                  <svg
                    viewBox="0 0 480 250"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full max-w-[440px] h-auto"
                    role="img"
                    aria-label="Reserved pour scene diagram: tilted jar pouring into an earthenware bowl with brass lid resting beside it"
                  >
                    {/* Contact shadow */}
                    <ellipse cx="272" cy="216" rx="86" ry="12" fill="#39291F" fillOpacity="0.12" />
                    <ellipse cx="136" cy="214" rx="40" ry="8" fill="#39291F" fillOpacity="0.1" />

                    {/* Brass lid resting beside the bowl (Beat 2 spec) */}
                    <rect
                      x="104"
                      y="196"
                      width="62"
                      height="14"
                      rx="4"
                      fill="#B88A44"
                      fillOpacity="0.85"
                    />

                    {/* Tilted frosted glass jar pivoting on lip (~118 deg) */}
                    <g transform="translate(178 74) rotate(116)">
                      <rect
                        x="-38"
                        y="-78"
                        width="76"
                        height="120"
                        rx="12"
                        fill="#F7F2E5"
                        stroke="#345237"
                        strokeWidth="1.8"
                      />
                      <line
                        x1="-22"
                        y1="-30"
                        x2="22"
                        y2="-30"
                        stroke="#B88A44"
                        strokeWidth="1.5"
                      />
                    </g>

                    {/* Powder ribbon guide (placeholder dotted stream) */}
                    <path
                      d="M214 90C234 118 250 144 264 176"
                      stroke="#7A5726"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray="2 7"
                      opacity="0.55"
                    />

                    {/* Bowl back & heap placeholder */}
                    <ellipse
                      cx="272"
                      cy="168"
                      rx="76"
                      ry="15"
                      fill="#DDD3BA"
                      stroke="#39291F"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M226 168C242 142 296 142 318 168"
                      fill="#B88A44"
                      fillOpacity="0.28"
                      stroke="#7A5726"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                    {/* Bowl front rim */}
                    <path
                      d="M196 168C196 202 230 218 272 218C314 218 348 202 348 168"
                      fill="#EDE6D3"
                      stroke="#39291F"
                      strokeWidth="1.8"
                    />
                  </svg>
                </div>

                <p className="text-xs text-brown-700 leading-relaxed">
                  {t("stageDetails")}
                </p>
              </div>
            </div>

            {/* Right: Beat 4 Reveal Target Preview */}
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
                {t("eyebrow")}
              </p>

              <h2
                id="pour-stage-heading"
                className="font-display text-3xl sm:text-4xl font-medium text-brown-900 leading-tight"
              >
                {t("title")}
              </h2>

              <p className="text-sm sm:text-base leading-relaxed text-brown-700">
                {t("subtitle")}
              </p>

              <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/70 p-5 space-y-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-forest-700">
                  {t("sampleProductLabel")}
                </span>
                <div>
                  <p
                    lang={locale === "te" ? "te" : "en"}
                    className="font-display text-2xl font-semibold text-brown-900"
                  >
                    {locale === "te" ? productTe : productEn}
                  </p>
                  <p
                    lang={locale === "te" ? "en" : "te"}
                    className={locale === "te" ? "text-sm text-brown-700" : "te-display text-lg text-forest-700"}
                  >
                    {locale === "te" ? productEn : productTe}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Badge variant="placeholder">{t("weightPlaceholder")}</Badge>
                  <Badge variant="placeholder">{t("pricePlaceholder")}</Badge>
                </div>

                {featuredPourProduct && (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() =>
                      addToCartPreview(
                        featuredPourProduct,
                        `${featuredPourProduct.name.en} added to preview bag`
                      )
                    }
                    className="w-full sm:w-auto mt-2"
                  >
                    Preview Add
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <TornPaperEdge fill="#F7F2E5" />
    </section>
  );
}
