"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Check, ShoppingBag, SkipForward } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { TornPaperEdge } from "@/components/brand/Ornaments";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { WeightSelector } from "@/components/product/WeightSelector";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDefaultVariant, getVariantById } from "@/lib/catalog/pricing";
import type { ProductRecord } from "@/lib/catalog/types";
import { Link } from "@/lib/i18n/navigation";
import { type PourAssetSet, resolvePourAssets } from "@/lib/pour/manifest";

const PourScrollAnimated = dynamic(
  () => import("@/components/pour/PourScrollAnimated.client"),
  { ssr: false }
);

interface PourScrollProps {
  product: ProductRecord | null;
  assets?: Partial<PourAssetSet> | null;
  mode?: "auto" | "static";
}

interface NetworkInfoLike {
  saveData?: boolean;
  effectiveType?: string;
}

function shouldUseStaticFallback(): boolean {
  if (typeof window === "undefined") return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (document.documentElement.dataset.reduceMotion === "true") return true;

  const nav = navigator as Navigator & {
    connection?: NetworkInfoLike;
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return true;
  if (
    nav.connection?.effectiveType === "2g" ||
    nav.connection?.effectiveType === "slow-2g"
  ) {
    return true;
  }
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) {
    return true;
  }
  return false;
}

/**
 * Reusable Signature Pour Scroll section (Spec Section 7).
 * - Dynamically loads GSAP + ScrollTrigger only when within 1.5 viewports
 * - Renders static composed still under reduced-motion, save-data, low memory, or error
 * - Admin-replaceable featured product and visual asset manifest
 */
export function PourScroll({
  product,
  assets: assetOverrides,
  mode = "auto",
}: PourScrollProps) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("pour");
  const tCat = useTranslations("catalogue");
  const { cartCount, setCartOpen, addToCartPreview, reduceMotion } =
    useStorePreview();

  const sentinelRef = React.useRef<HTMLElement>(null);
  const [inRange, setInRange] = React.useState(false);
  const [assetError, setAssetError] = React.useState(false);
  const [envStatic, setEnvStatic] = React.useState(false);

  const assets = React.useMemo(
    () => resolvePourAssets(assetOverrides),
    [assetOverrides]
  );

  React.useEffect(() => {
    const check = () => setEnvStatic(shouldUseStaticFallback());
    check();
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    mql.addEventListener("change", check);
    return () => mql.removeEventListener("change", check);
  }, [reduceMotion]);

  React.useEffect(() => {
    if (mode === "static" || envStatic || reduceMotion || assetError) return;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInRange(true);
          observer.disconnect();
        }
      },
      { rootMargin: "150% 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [mode, envStatic, reduceMotion, assetError]);

  const defaultVariant = product ? getDefaultVariant(product) : null;
  const [selectedVariantId, setSelectedVariantId] = React.useState(
    defaultVariant?.id ?? ""
  );
  const [justAdded, setJustAdded] = React.useState(false);

  const activeVariant = product
    ? getVariantById(product, selectedVariantId)
    : null;

  const productEn = product?.name.en ?? t("sampleProductEn");
  const productTe = product?.name.te ?? t("sampleProductTe");

  const useStatic =
    mode === "static" || reduceMotion || envStatic || assetError || !inRange;

  const handleStaticAdd = () => {
    if (!product || !activeVariant) return;
    addToCartPreview(
      product,
      `${product.name.en} (${activeVariant.label}) added to preview bag`,
      activeVariant.id,
      1
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <section
      id="pour-scroll-stage"
      ref={sentinelRef}
      aria-labelledby="pour-stage-heading"
      className="relative bg-forest-800 text-ivory-100"
    >
      {!useStatic ? (
        <PourScrollAnimated
          product={product}
          assets={assets}
          onAssetError={() => setAssetError(true)}
        />
      ) : (
        /* Static Composed Still Fallback (Spec 7.7) */
        <div>
          <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 pt-6 sm:px-8 xl:px-12">
            <a
              href="#categories"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-ivory-100/30 bg-forest-700/80 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-ivory-100 hover:bg-forest-700"
            >
              <SkipForward className="h-3.5 w-3.5 stroke-[1.75]" />
              <span>{t("skip")}</span>
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open preview cart"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gold-500/60 bg-ivory-100 px-4 text-xs font-semibold text-brown-900 hover:bg-ivory-200 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 stroke-[1.5] text-forest-700" />
              <span>
                {cartCount} {cartCount === 1 ? "item" : "items"}
              </span>
            </button>
          </div>

          <div className="mx-auto max-w-[1320px] px-4 py-10 sm:px-8 lg:py-14 xl:px-12">
            <div className="paper-grain rounded-[14px] border border-gold-500/40 bg-ivory-100 text-brown-900 p-6 sm:p-10">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
                  {t("eyebrow")}
                </p>
                <Badge variant="placeholder">
                  {assetError ? t("fallbackBadge") : t("prototypeBadge")}
                </Badge>
              </div>

              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <div className="relative aspect-[40/27] w-full overflow-hidden rounded-[12px] border border-ivory-300 bg-ivory-100">
                    {!assetError ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={assets.staticStill}
                        alt={t("sceneAlt", { product: productEn })}
                        onError={() => setAssetError(true)}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                        <p className="font-display text-lg font-medium text-brown-900">
                          {productEn}
                        </p>
                        <p lang="te" className="te-display text-xl text-forest-700">
                          {productTe}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
                      {t("sampleProductLabel")}
                    </span>
                    <h2
                      id="pour-stage-heading"
                      lang={locale === "te" ? "te" : "en"}
                      className={
                        locale === "te"
                          ? "te-display text-3xl sm:text-4xl font-semibold text-brown-900 leading-tight"
                          : "font-display text-3xl sm:text-4xl font-medium text-brown-900 leading-tight"
                      }
                    >
                      {locale === "te" ? productTe : productEn}
                    </h2>
                    <p
                      lang={locale === "te" ? "en" : "te"}
                      className={
                        locale === "te"
                          ? "font-display text-lg text-brown-700"
                          : "te-display text-xl text-forest-700"
                      }
                    >
                      {locale === "te" ? productEn : productTe}
                    </p>
                  </div>

                  <p className="text-sm text-brown-700 leading-relaxed">
                    {t("subtitle")}
                  </p>

                  {product && (
                    <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/75 p-4 space-y-3">
                      <PriceDisplay
                        amountPaise={activeVariant?.pricePaise}
                        demoLabel={tCat("demoPriceLabel")}
                        size="md"
                      />

                      <WeightSelector
                        variants={product.variants}
                        selectedId={activeVariant?.id ?? ""}
                        onChange={setSelectedVariantId}
                        compact
                      />

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <Button
                          type="button"
                          variant="primary"
                          onClick={handleStaticAdd}
                          className="flex-1 min-w-[140px]"
                        >
                          {justAdded ? (
                            <>
                              <Check className="h-4 w-4 stroke-[2]" />
                              <span>{tCat("added")}</span>
                            </>
                          ) : (
                            <span>{tCat("addToCart")}</span>
                          )}
                        </Button>
                        <Button asChild variant="secondary">
                          <Link href={`/product/${product.slug}`}>
                            <span>{t("viewProduct")}</span>
                            <ArrowRight className="h-4 w-4 stroke-[1.5]" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <TornPaperEdge fill="#F7F2E5" />
        </div>
      )}
    </section>
  );
}
