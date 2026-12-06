"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { KolamCorner } from "@/components/brand/Ornaments";
import { Badge } from "@/components/ui/badge";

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
          {/* Left: Tall 4:5 Photography Placeholder */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] w-full rounded-[14px] border border-dashed border-gold-500/60 bg-forest-700/55 p-6 flex flex-col justify-between">
              <KolamCorner position="top-right" className="absolute right-3 top-3" />
              <Badge variant="placeholderDark" className="self-start">
                {t("imageLabel")}
              </Badge>

              <div className="my-auto flex flex-col items-center justify-center text-center px-4">
                <svg
                  width="76"
                  height="76"
                  viewBox="0 0 80 80"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    stroke="#B88A44"
                    strokeWidth="1.2"
                    strokeDasharray="3 4"
                  />
                  <path
                    d="M22 44C24 55 31 60 40 60C49 60 56 55 58 44H22Z"
                    stroke="#F7F2E5"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M40 20C34 24 32 32 40 37C48 32 46 24 40 20Z"
                    stroke="#B88A44"
                    strokeWidth="1.5"
                  />
                </svg>
                <p className="mt-4 text-sm text-ivory-200/85 max-w-[28ch] leading-relaxed">
                  {t("imageHint")}
                </p>
              </div>

              <span className="text-[11px] uppercase tracking-[0.14em] text-ivory-200/70">
                4:5 Portrait Frame
              </span>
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
