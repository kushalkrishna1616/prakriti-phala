"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { KolamCorner } from "@/components/brand/Ornaments";
import { Badge } from "@/components/ui/badge";
import { OptimizedImage } from "@/components/ui/OptimizedImage";

/**
 * Spec Section 3.8: Two-column editorial block on forest-800.
 * All copy remains clearly labelled [PLACEHOLDER] until supplied by the brand.
 */
export function BrandStorySection() {
  const t = useTranslations("story");

  return (
    <section
      id="our-story"
      aria-labelledby="our-story-heading"
      className="dark-surface relative bg-forest-800 text-ivory-100 py-16 sm:py-22 lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left: Tall 4:5 Heritage Kitchen Photography */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] border border-gold-500/45 bg-forest-700/55 p-6 flex flex-col justify-between">
              <OptimizedImage
                src="/images/heritage-story.jpg"
                alt={t("imageLabel")}
                fill
                sizes="(max-width: 1024px) 92vw, 520px"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-forest-800/65 via-transparent to-forest-800/35"
              />
              <KolamCorner position="top-right" className="absolute right-3 top-3 z-10" />
              <Badge variant="placeholderDark" className="relative z-10 self-start">
                {t("imageLabel")}
              </Badge>
            </div>
          </div>

          {/* Right: Editorial Story Placeholders */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ivory-200/80">
              {t("eyebrow")}
            </p>
            <h2
              id="our-story-heading"
              className="font-display text-[30px] sm:text-[38px] lg:text-[44px] font-medium leading-tight text-ivory-100"
            >
              {t("title")}
            </h2>

            <div className="space-y-4 max-w-[60ch] text-base leading-relaxed text-ivory-200/90">
              <p className="rounded-[10px] border border-dashed border-gold-500/45 bg-forest-700/35 px-4 py-3">
                {t("p1")}
              </p>
              <p className="rounded-[10px] border border-dashed border-gold-500/45 bg-forest-700/35 px-4 py-3">
                {t("p2")}
              </p>
              <p className="rounded-[10px] border border-dashed border-gold-500/45 bg-forest-700/35 px-4 py-3">
                {t("p3")}
              </p>
            </div>

            {/* Pull-quote frame in Fraunces italic with gold quotation mark */}
            <blockquote className="relative mt-6 border-l-2 border-gold-500 pl-5 py-1">
              <span
                aria-hidden="true"
                className="font-display text-4xl leading-none text-gold-500 select-none"
              >
                “
              </span>
              <p className="font-display italic text-lg sm:text-xl text-ivory-100 leading-relaxed">
                {t("quote")}
              </p>
            </blockquote>
          </div>
        </div>
      </div>
    </section>
  );
}
