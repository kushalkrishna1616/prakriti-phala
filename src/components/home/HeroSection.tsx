"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { TornPaperEdge } from "@/components/brand/Ornaments";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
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
              <OptimizedImage
                src="/images/hero-editorial.jpg"
                alt={t("stillLifeTitle")}
                fill
                priority
                sizes="(max-width: 1024px) 92vw, 560px"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-800/92 via-forest-800/20 to-forest-800/45"
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <Badge variant="placeholderDark">{t("stillLifeBadge")}</Badge>
              </div>

              <div className="relative z-10 border-t border-gold-500/35 pt-3">
                <p className="font-display text-sm font-medium text-ivory-100">
                  {t("stillLifeTitle")}
                </p>
                <p className="mt-0.5 text-xs text-ivory-200/85 leading-relaxed">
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
