"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { TornPaperEdge } from "@/components/brand/Ornaments";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

export function HeroSection() {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("hero");
  const { reduceMotion } = useStorePreview();

  const easeCalm: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

  return (
    <section
      id="top"
      className="dark-surface relative overflow-hidden bg-forest-700 text-ivory-100"
    >
      {/* 6% ivory Telugu watermark spanning width */}
      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 0.06 }}
        transition={{ duration: 0.9, ease: easeCalm }}
        className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center overflow-hidden"
      >
        <span
          lang="te"
          className="te-display whitespace-nowrap text-[20vw] lg:text-[15vw] font-semibold leading-none text-ivory-100"
        >
          ప్రకృతి ఫల
        </span>
      </motion.div>

      <div className="relative mx-auto max-w-[1320px] px-4 pt-8 pb-12 sm:px-8 sm:pt-12 sm:pb-16 lg:px-12 lg:py-16 xl:py-20">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Still-Life Scenography Composition: First on mobile, cols 7-12 on desktop */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.08, ease: easeCalm }}
            className="order-1 lg:order-2 lg:col-span-6"
          >
            <div className="relative mx-auto aspect-[4/3] sm:aspect-[5/4] lg:aspect-[4/4] max-w-[560px] rounded-[14px] border border-gold-500/40 bg-forest-800/85 p-5 sm:p-7 flex flex-col justify-between overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="placeholderDark">{t("stillLifeBadge")}</Badge>
                <span className="text-[11px] uppercase tracking-[0.14em] text-ivory-200/70">
                  LCP Frame Slot
                </span>
              </div>

              {/* Architectural Still-Life SVG Composition (Bowl + Jar + Leaves + Spoon) */}
              <div className="my-auto flex items-center justify-center py-4">
                <svg
                  viewBox="0 0 420 260"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-full max-w-[360px] h-auto"
                  aria-hidden="true"
                >
                  {/* Warm ivory linen cloth drape */}
                  <rect
                    x="32"
                    y="164"
                    width="356"
                    height="72"
                    rx="12"
                    fill="#EDE6D3"
                    fillOpacity="0.12"
                    stroke="#B88A44"
                    strokeOpacity="0.35"
                    strokeDasharray="3 4"
                  />
                  {/* Soft contact shadows */}
                  <ellipse cx="148" cy="196" rx="68" ry="12" fill="#1D2E20" fillOpacity="0.65" />
                  <ellipse cx="282" cy="198" rx="44" ry="10" fill="#1D2E20" fillOpacity="0.65" />

                  {/* Frosted glass & brass lidded jar (right) */}
                  <rect
                    x="244"
                    y="66"
                    width="76"
                    height="126"
                    rx="14"
                    fill="#F7F2E5"
                    fillOpacity="0.14"
                    stroke="#F7F2E5"
                    strokeOpacity="0.7"
                    strokeWidth="1.6"
                  />
                  <rect
                    x="252"
                    y="52"
                    width="60"
                    height="14"
                    rx="5"
                    fill="#B88A44"
                    fillOpacity="0.88"
                  />
                  <rect
                    x="258"
                    y="108"
                    width="48"
                    height="46"
                    rx="6"
                    fill="#F7F2E5"
                    fillOpacity="0.92"
                  />
                  <line x1="268" y1="124" x2="296" y2="124" stroke="#345237" strokeWidth="1.5" />
                  <line x1="272" y1="134" x2="292" y2="134" stroke="#7A5726" strokeWidth="1.2" />

                  {/* Handmade stoneware bowl (left) */}
                  <path
                    d="M84 142C84 176 112 194 148 194C184 194 212 176 212 142H84Z"
                    fill="#39291F"
                    stroke="#B88A44"
                    strokeWidth="1.6"
                  />
                  <ellipse
                    cx="148"
                    cy="142"
                    rx="64"
                    ry="13"
                    fill="#5A4637"
                    stroke="#B88A44"
                    strokeWidth="1.4"
                  />

                  {/* Small brass spoon */}
                  <path
                    d="M178 134L226 98"
                    stroke="#B88A44"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="175"
                    cy="136"
                    rx="9"
                    ry="5"
                    transform="rotate(-32 175 136)"
                    fill="#B88A44"
                  />

                  {/* Scattered botanical leaves */}
                  <path
                    d="M52 176C64 162 84 162 92 176C80 186 64 186 52 176Z"
                    fill="#DCE4D8"
                    fillOpacity="0.22"
                    stroke="#DCE4D8"
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M326 174C338 162 356 164 364 176C352 186 336 184 326 174Z"
                    fill="#DCE4D8"
                    fillOpacity="0.22"
                    stroke="#DCE4D8"
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                  />
                </svg>
              </div>

              <div className="border-t border-gold-500/30 pt-3">
                <p className="font-display text-sm font-medium text-ivory-100">
                  {t("stillLifeTitle")}
                </p>
                <p className="mt-0.5 text-xs text-ivory-200/80 leading-relaxed">
                  {t("stillLifeNote")}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Copy & Actions: Second on mobile, cols 1-6 on desktop */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.16, ease: easeCalm }}
            className="order-2 lg:order-1 lg:col-span-6 space-y-6"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ivory-200/85">
              {t("eyebrow")}
            </p>

            <div className="space-y-3">
              {locale === "te" ? (
                <>
                  <h1
                    lang="te"
                    className="te-display text-[38px] sm:text-[48px] lg:text-[64px] font-semibold leading-[1.3] text-ivory-100"
                  >
                    {t("headlineTe")}
                  </h1>
                  <p className="font-display text-xl sm:text-2xl text-ivory-200/90">
                    {t("headlineEn")}
                  </p>
                </>
              ) : (
                <>
                  <h1 className="font-display text-[42px] leading-[1.08] sm:text-[56px] lg:text-[72px] xl:text-[80px] font-medium tracking-[-0.015em] text-ivory-100">
                    {t("headlineEn")}
                  </h1>
                  <p
                    lang="te"
                    className="te-display text-xl sm:text-2xl text-ivory-200/90"
                  >
                    {t("headlineTe")}
                  </p>
                </>
              )}
            </div>

            <p className="max-w-[52ch] text-base sm:text-lg leading-relaxed text-ivory-200/90">
              {t("subcopy")}
            </p>

            {/* Primary CTAs: Shop Powders & Shop Flakes */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 pt-2">
              <Button asChild variant="primary" className="w-full sm:w-auto">
                <Link href="/shop/podulu">{t("shopPowders")}</Link>
              </Button>
              <Button
                asChild
                variant="secondaryLight"
                className="w-full sm:w-auto"
              >
                <Link href="/shop/palukulu">{t("shopFlakes")}</Link>
              </Button>
            </div>
          </motion.div>
        </div>

        {/* Scroll Hint */}
        <div className="mt-10 hidden sm:flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-ivory-200/75">
          <span className="h-px w-10 bg-gold-500" aria-hidden="true" />
          <a
            href="#categories"
            className={cn(
              "inline-flex items-center gap-1.5 hover:text-ivory-100 transition-colors"
            )}
          >
            <span>{t("scrollHint")}</span>
            <ArrowDown className="h-3.5 w-3.5 stroke-[1.5]" />
          </a>
        </div>
      </div>

      {/* Hand-torn paper edge transitioning directly into ivory CategoryShowcase */}
      <TornPaperEdge fill="#F7F2E5" />
    </section>
  );
}
