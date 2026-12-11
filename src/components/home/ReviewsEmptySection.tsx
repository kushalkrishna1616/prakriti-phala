"use client";

import * as React from "react";
import { MessageSquareQuote } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";

/**
 * Spec Section 3.9: Honest launch empty state — no invented customer reviews.
 */
export function ReviewsEmptySection() {
  const t = useTranslations("reviews");

  return (
    <section
      aria-labelledby="reviews-heading"
      className="bg-ivory-200/65 border-y border-ivory-300 py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
              {t("eyebrow")}
            </p>
            <h2
              id="reviews-heading"
              className="mt-1.5 font-display text-[28px] sm:text-[36px] font-medium text-brown-900 leading-tight"
            >
              {t("title")}
            </h2>
          </div>
          <Badge variant="placeholder">{t("badge")}</Badge>
        </div>

        <div className="mt-8 rounded-[14px] border border-ivory-300 bg-ivory-100 p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="flex items-start gap-4 max-w-[56ch]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-ivory-300 bg-ivory-200 text-forest-700">
              <MessageSquareQuote className="h-5 w-5 stroke-[1.5]" />
            </div>
            <div>
              <h3 className="font-display text-xl font-medium text-brown-900">
                {t("emptyTitle")}
              </h3>
              <p className="mt-1.5 text-sm text-brown-700 leading-relaxed">
                {t("emptyBody")}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-ivory-300 bg-ivory-200 px-4 py-2 text-xs font-medium text-brown-700">
            {t("emptyAction")}
          </span>
        </div>
      </div>
    </section>
  );
}
