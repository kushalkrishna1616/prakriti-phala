"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Check, ShoppingBag, SkipForward } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { TornPaperEdge } from "@/components/brand/Ornaments";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { WeightSelector } from "@/components/product/WeightSelector";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Button } from "@/components/ui/button";
import { getDefaultVariant, getVariantById } from "@/lib/catalog/pricing";
import type { ProductRecord } from "@/lib/catalog/types";
import { Link } from "@/lib/i18n/navigation";
import { type PourAssetSet, resolvePourAssets } from "@/lib/pour/manifest";

function PourUprightPlaceholder({ assets }: { assets: PourAssetSet }) {
  return (
    <section className="relative min-h-[100svh] w-full overflow-hidden flex flex-col justify-between bg-forest-800 text-ivory-100">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={assets.bg}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-bottom pointer-events-none"
      />
      <div className="relative z-10 mx-auto my-auto w-full max-w-[1320px] px-4 sm:px-8 xl:px-12">
        <div className="lg:w-7/12 relative aspect-[40/27] max-w-[760px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assets.shadow} alt="" className="absolute inset-0 h-full w-full object-contain" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assets.bowlBack} alt="" className="absolute inset-0 h-full w-full object-contain" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assets.lid} alt="" className="absolute inset-0 h-full w-full object-contain" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assets.jar} alt="" className="absolute inset-0 h-full w-full object-contain" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assets.bowlFront} alt="" className="absolute inset-0 h-full w-full object-contain" />
        </div>
      </div>
      <TornPaperEdge fill="#F7F2E5" />
    </section>
  );
}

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

const emptySubscribe = () => () => {};

function subscribeReducedMotion(callback: () => void) {
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getEnvStaticSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;

  const nav = navigator as Navigator & {
    connection?: NetworkInfoLike;
  };
  if (nav.connection?.saveData) return true;
  if (
    nav.connection?.effectiveType === "2g" ||
    nav.connection?.effectiveType === "slow-2g"
  ) {
    return true;
  }
  return false;
}

/**
 * Full-screen Signature Pour section:
 * - Renders upright scene immediately while GSAP chunk loads cleanly
 * - Drops to static composed still only on reduced-motion, 2G/saveData, low memory, or error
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

  const [assetError, setAssetError] = React.useState(false);
  const [allowAnimatedOverride, setAllowAnimatedOverride] =
    React.useState(false);

  const hydrated = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const envStatic = React.useSyncExternalStore(
    subscribeReducedMotion,
    getEnvStaticSnapshot,
    () => false
  );

  const assets = React.useMemo(
    () => resolvePourAssets(assetOverrides),
    [assetOverrides]
  );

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
    mode === "static" ||
    assetError ||
    ((reduceMotion || envStatic) && !allowAnimatedOverride);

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

  if (!hydrated && !useStatic) {
    return (
      <div id="pour-scroll-stage">
        <PourUprightPlaceholder assets={assets} />
      </div>
    );
  }

  return (
    <section
      id="pour-scroll-stage"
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
        /* Static Composed Still Fallback (Reduced Motion / Save-Data / Error) */
        <div className="relative min-h-[100svh] w-full overflow-hidden flex flex-col justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={assets.bg}
            alt=""
            onError={() => setAssetError(true)}
            className="absolute inset-0 h-full w-full object-cover object-bottom pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-forest-800/70 via-forest-800/15 to-brown-900/35 pointer-events-none"
          />

          <div className="relative z-10 mx-auto flex w-full max-w-[1320px] items-center justify-between gap-4 px-4 pt-6 sm:px-8 xl:px-12">
            <a
              href="#categories"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-ivory-100/35 bg-forest-800/80 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-ivory-100 hover:bg-forest-700"
            >
              <SkipForward className="h-3.5 w-3.5 stroke-[1.75]" />
              <span>{t("skip")}</span>
            </a>

            <div className="flex items-center gap-2">
              {!assetError && (reduceMotion || envStatic) && (
                <button
                  type="button"
                  onClick={() => setAllowAnimatedOverride(true)}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-ivory-100/35 bg-forest-800/80 px-4 text-xs font-semibold text-ivory-100 hover:bg-forest-700 cursor-pointer"
                >
                  Enable scroll pour
                </button>
              )}

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label="Open preview cart"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gold-500/60 bg-ivory-100 px-4 text-xs font-semibold text-brown-900 shadow-lift hover:bg-ivory-200 cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4 stroke-[1.5] text-forest-700" />
                <span>
                  {cartCount} {cartCount === 1 ? "item" : "items"}
                </span>
              </button>
            </div>
          </div>

          <div className="relative z-10 mx-auto my-auto w-full max-w-[1320px] px-4 py-8 sm:px-8 xl:px-12">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="relative mx-auto aspect-[40/27] w-full max-w-[760px]">
                  {!assetError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={assets.staticStill}
                      alt={t("sceneAlt", { product: productEn })}
                      onError={() => setAssetError(true)}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-[14px] bg-ivory-100/90 p-6 text-center text-brown-900">
                      <p className="font-display text-xl font-medium">
                        {productEn}
                      </p>
                      <p lang="te" className="te-display text-2xl text-forest-700">
                        {productTe}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-[14px] border border-ivory-300 bg-ivory-100/95 p-6 sm:p-7 text-brown-900 shadow-lift space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest-700">
                      {t("eyebrow")} · {t("collectionLabel")}
                    </span>
                    <span className="rounded-full border border-dashed border-gold-500 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-gold-ink">
                      {t("previewNote")}
                    </span>
                  </div>

                  <div>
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
                          ? "font-display text-lg text-brown-700 mt-0.5"
                          : "te-display text-xl text-forest-700 mt-0.5"
                      }
                    >
                      {locale === "te" ? productEn : productTe}
                    </p>
                  </div>

                  <p className="text-sm text-brown-700 leading-relaxed">
                    {t("subtitle")}
                  </p>

                  {product && (
                    <div className="space-y-3 pt-1 border-t border-ivory-300">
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

          <div className="relative z-10">
            <TornPaperEdge fill="#F7F2E5" />
          </div>
        </div>
      )}
    </section>
  );
}
