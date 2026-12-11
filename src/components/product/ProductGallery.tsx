"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import type { ProductRecord } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export function ProductGallery({ product }: { product: ProductRecord }) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("catalogue");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [zoomOpen, setZoomOpen] = React.useState(false);

  const slots = product.media;
  const activeSlot = slots[activeIndex] ?? slots[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? slots.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === slots.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-4">
      {/* Main 4:5 Photo or Placeholder Gallery Frame */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] border border-ivory-300 bg-ivory-200 flex flex-col justify-between">
        {activeSlot?.url ? (
          <>
            <OptimizedImage
              src={activeSlot.url}
              alt={activeSlot.alt.en || product.name.en}
              fill
              priority
              sizes="(max-width: 768px) 94vw, 48vw"
              className="object-cover"
            />
            <div className="pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between gap-2">
              {product.status !== "published" ? (
                <Badge variant="placeholder" className="pointer-events-auto">
                  {t("draftBadge")}
                </Badge>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Inspect full-size product image"
                className="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-ivory-300 bg-ivory-100/90 text-brown-900 hover:border-gold-500 cursor-pointer"
              >
                <Maximize2 className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex h-full flex-col justify-between p-5 sm:p-7">
            <div className="flex items-center justify-between gap-2">
              {product.status !== "published" ? (
                <Badge variant="placeholder">{t("draftBadge")}</Badge>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Inspect full-size placeholder view"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ivory-300 bg-ivory-100/90 text-brown-900 hover:border-gold-500 cursor-pointer"
              >
                <Maximize2 className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            <div className="my-auto flex flex-col items-center justify-center text-center px-4">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border border-dashed border-gold-500/80 bg-ivory-100/90">
                <svg
                  width="42"
                  height="42"
                  viewBox="0 0 32 32"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M16 6C12.5 8 11.5 12 16 15C20.5 12 19.5 8 16 6Z"
                    stroke="#345237"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M7 18C8.5 23 11.8 25.5 16 25.5C20.2 25.5 23.5 23 25 18"
                    stroke="#7A5726"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <p
                lang="te"
                className="mt-4 te-display text-3xl font-semibold text-forest-700"
              >
                {product.name.te ?? "—"}
              </p>
              <p className="mt-1 font-display text-lg text-brown-900">
                {product.name.en}
              </p>
              <p className="mt-2 text-xs uppercase tracking-[0.14em] text-gold-ink">
                {locale === "te"
                  ? activeSlot?.slotLabel.te
                  : activeSlot?.slotLabel.en}{" "}
                — {t("photoPending")}
              </p>
            </div>
            <div />
          </div>
        )}

        {/* Mobile/Desktop Next & Prev Controls + Dots */}
        {slots.length > 1 && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image slot"
              className="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-ivory-300 bg-ivory-100/90 text-brown-900 hover:border-gold-500 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 stroke-[1.75]" />
            </button>

            <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-ivory-100/85 px-3 py-1.5" role="tablist" aria-label="Gallery slots">
              {slots.map((slot, idx) => (
                <button
                  key={slot.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={slot.slotLabel.en}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    "h-2.5 rounded-full transition-all cursor-pointer",
                    idx === activeIndex
                      ? "w-6 bg-forest-700"
                      : "w-2.5 bg-brown-700/30 hover:bg-brown-700/55"
                  )}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image slot"
              className="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-ivory-300 bg-ivory-100/90 text-brown-900 hover:border-gold-500 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4 stroke-[1.75]" />
            </button>
          </div>
        )}
      </div>

      {/* Thumbnail Strip */}
      <div className="grid grid-cols-4 gap-2.5">
        {slots.map((slot, idx) => (
          <button
            key={slot.id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className={cn(
              "relative flex flex-col items-center justify-center overflow-hidden rounded-[10px] border text-center transition-colors cursor-pointer min-h-[68px]",
              idx === activeIndex
                ? "border-forest-700 bg-forest-100 text-forest-800"
                : "border-ivory-300 bg-ivory-200/70 text-brown-700 hover:border-gold-500"
            )}
          >
            {slot.url ? (
              <OptimizedImage
                src={slot.url}
                alt={slot.alt.en || product.name.en}
                fill
                sizes="120px"
                className="object-cover"
              />
            ) : (
              <div className="px-2 py-3">
                <span className="block text-[11px] font-semibold leading-tight">
                  {locale === "te" ? slot.slotLabel.te : slot.slotLabel.en}
                </span>
                <span className="mt-1 block text-[10px] text-brown-700/80">
                  Slot {idx + 1}
                </span>
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Lightbox Zoom Preview */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name.en} zoomed view`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-brown-900/75 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-lg rounded-[14px] border border-ivory-300 bg-ivory-100 p-6 sm:p-8 text-center shadow-lift">
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoom preview"
              className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-ivory-300 bg-ivory-100 text-brown-900 hover:border-gold-500 cursor-pointer"
            >
              <X className="h-5 w-5 stroke-[1.5]" />
            </button>
            {activeSlot?.url ? (
              <OptimizedImage
                src={activeSlot.url}
                alt={activeSlot.alt.en || product.name.en}
                width={900}
                height={1125}
                sizes="(max-width: 768px) 90vw, 520px"
                className="mx-auto max-h-[65vh] w-auto rounded-[10px] object-contain"
              />
            ) : (
              <>
                <Badge variant="placeholder">{t("photoPending")}</Badge>
                <p
                  lang="te"
                  className="mt-6 te-display text-4xl font-semibold text-forest-700"
                >
                  {product.name.te ?? "—"}
                </p>
                <p className="mt-2 font-display text-2xl text-brown-900">
                  {product.name.en}
                </p>
                <p className="mt-3 text-sm text-brown-700">
                  {locale === "te"
                    ? activeSlot?.alt.te ?? activeSlot?.alt.en
                    : activeSlot?.alt.en}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
