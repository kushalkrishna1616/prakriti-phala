"use client";

import * as React from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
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
import { POUR_MANIFEST, type PourAssetSet } from "@/lib/pour/manifest";

gsap.registerPlugin(useGSAP, ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

interface PourScrollAnimatedProps {
  product: ProductRecord | null;
  assets: PourAssetSet;
  onAssetError: () => void;
}

export default function PourScrollAnimated({
  product,
  assets,
  onAssetError,
}: PourScrollAnimatedProps) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("pour");
  const tCat = useTranslations("catalogue");
  const { cartCount, setCartOpen, addToCartPreview } = useStorePreview();

  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const eyebrowRef = React.useRef<HTMLDivElement>(null);
  const shadowRef = React.useRef<HTMLImageElement>(null);
  const lidRef = React.useRef<HTMLImageElement>(null);
  const bowlBackRef = React.useRef<HTMLImageElement>(null);
  const bowlFrontRef = React.useRef<HTMLImageElement>(null);
  const heapRef = React.useRef<HTMLImageElement>(null);
  const streamRef = React.useRef<HTMLDivElement>(null);
  const jarRef = React.useRef<HTMLImageElement>(null);
  const particlesRef = React.useRef<HTMLImageElement>(null);
  const infoCardRef = React.useRef<HTMLDivElement>(null);
  const progressBarRef = React.useRef<HTMLDivElement>(null);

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

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop:
            "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
          tablet:
            "(min-width: 640px) and (max-width: 1023px) and (prefers-reduced-motion: no-preference)",
          mobile:
            "(max-width: 639px) and (prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          const { desktop, tablet, mobile } = ctx.conditions ?? {};
          const triggerEl = mobile ? wrapperRef.current : stageRef.current;
          if (!triggerEl) return;

          const pivotOrigin = `${POUR_MANIFEST.pivotPercent.x}% ${POUR_MANIFEST.pivotPercent.y}%`;
          const spriteState = { frame: 0 };

          // Initial resting states (Beat 1 pre-arrival)
          gsap.set(
            [
              bowlBackRef.current,
              bowlFrontRef.current,
              jarRef.current,
              lidRef.current,
              shadowRef.current,
            ],
            { opacity: 0, y: 24 }
          );
          gsap.set(eyebrowRef.current, { opacity: 0, y: 12 });
          gsap.set(jarRef.current, {
            rotation: 0,
            transformOrigin: pivotOrigin,
          });
          gsap.set(heapRef.current, {
            opacity: 0,
            scale: 0.25,
            transformOrigin: "61.25% 74%",
          });
          gsap.set(streamRef.current, {
            opacity: 0,
            clipPath: "inset(0% 0% 100% 0%)",
          });
          if (particlesRef.current) {
            gsap.set(particlesRef.current, { opacity: 0, y: -6 });
          }
          gsap.set(infoCardRef.current, { opacity: 0, y: 18 });
          gsap.set(progressBarRef.current, { scaleX: 0, transformOrigin: "left center" });

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: triggerEl,
              start: "top top",
              end: desktop
                ? "+=230%"
                : tablet
                  ? "+=170%"
                  : "bottom bottom",
              pin: Boolean(desktop || tablet),
              scrub: mobile ? 0.5 : 0.6,
              anticipatePin: desktop || tablet ? 1 : 0,
              invalidateOnRefresh: true,
              onToggle: (self) => {
                document.documentElement.dataset.pourActive = self.isActive
                  ? "true"
                  : "false";
                const willChangeVal = self.isActive ? "transform" : "auto";
                if (jarRef.current) jarRef.current.style.willChange = willChangeVal;
                if (streamRef.current)
                  streamRef.current.style.willChange = willChangeVal;
              },
              onUpdate: (self) => {
                if (progressBarRef.current) {
                  progressBarRef.current.style.transform = `scaleX(${self.progress})`;
                }
              },
            },
          });

          // Beat 1 (0–15%): Jar, lid, and bowl arrive calmly
          tl.to(
            eyebrowRef.current,
            { opacity: 1, y: 0, duration: 0.11, ease: "power2.out" },
            0
          )
            .to(
              [
                shadowRef.current,
                bowlBackRef.current,
                bowlFrontRef.current,
                lidRef.current,
                jarRef.current,
              ],
              {
                opacity: 1,
                y: 0,
                duration: 0.14,
                stagger: 0.015,
                ease: "power2.out",
              },
              0.01
            );

          // Beat 2 (15–40%): Jar tilts gracefully toward the bowl
          tl.to(
            jarRef.current,
            {
              rotation: 112,
              duration: 0.25,
              ease: "power1.inOut",
            },
            0.15
          ).to(
            shadowRef.current,
            { x: -12, opacity: 0.85, duration: 0.25 },
            0.15
          );

          // Beat 3 (40–75%): Powder ribbon pours, mound grows inside bowl
          tl.set(streamRef.current, { opacity: 1 }, 0.4)
            .to(
              streamRef.current,
              {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 0.09,
                ease: "power1.out",
              },
              0.4
            )
            .to(
              heapRef.current,
              {
                opacity: 1,
                scale: 1,
                duration: 0.28,
                ease: "power1.out",
              },
              0.44
            );

          // Optional WebP sprite stream progression on desktop/tablet when supplied
          if ((desktop || tablet) && assets.streamSprite) {
            const { frames, columns } = assets.streamSprite;
            tl.to(
              spriteState,
              {
                frame: frames - 1,
                duration: 0.3,
                onUpdate: () => {
                  if (!streamRef.current) return;
                  const idx = Math.min(
                    frames - 1,
                    Math.max(0, Math.round(spriteState.frame))
                  );
                  const col = idx % columns;
                  const row = Math.floor(idx / columns);
                  streamRef.current.style.backgroundPosition = `${-col * 100}% ${-row * 100}%`;
                },
              },
              0.42
            );
          }

          // Subtle particles on desktop and tablet only (omitted on mobile)
          if ((desktop || tablet) && particlesRef.current) {
            tl.to(
              particlesRef.current,
              { opacity: 0.85, y: 6, duration: 0.18, ease: "power1.out" },
              0.46
            ).to(
              particlesRef.current,
              { opacity: 0, y: 14, duration: 0.1 },
              0.66
            );
          }

          // Stream tapers out cleanly as pour completes
          tl.to(
            streamRef.current,
            {
              clipPath: "inset(100% 0% 0% 0%)",
              opacity: 0,
              duration: 0.08,
              ease: "power1.in",
            },
            0.68
          );

          // Beat 4 (75–90%): Product name, Telugu name, weight chips & CTA reveal
          tl.to(
            infoCardRef.current,
            {
              opacity: 1,
              y: 0,
              duration: 0.15,
              ease: "power2.out",
            },
            0.75
          );

          // Beat 5 (90–100%): Jar eases back slightly before natural release
          tl.to(
            jarRef.current,
            {
              rotation: 94,
              duration: 0.1,
              ease: "power1.out",
            },
            0.9
          );
        }
      );

      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 150);

      return () => {
        window.clearTimeout(refreshTimer);
        document.documentElement.dataset.pourActive = "false";
        mm.revert();
      };
    },
    { scope: wrapperRef, dependencies: [assets] }
  );

  const handleAdd = () => {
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
    <div
      ref={wrapperRef}
      className="relative max-sm:h-[210svh] sm:h-auto"
    >
      <div
        ref={stageRef}
        className="max-sm:sticky max-sm:top-0 max-sm:min-h-[100svh] sm:min-h-[100svh] flex flex-col justify-between bg-forest-800 text-ivory-100"
      >
        {/* Top Persistent Escape Hatch & Docked Mini-Cart */}
        <div className="relative z-20 mx-auto flex w-full max-w-[1320px] items-center justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-6 xl:px-12">
          <a
            href="#categories"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-ivory-100/30 bg-forest-700/85 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-ivory-100 hover:bg-forest-700"
          >
            <SkipForward className="h-3.5 w-3.5 stroke-[1.75]" />
            <span>{t("skip")}</span>
          </a>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block h-1 w-24 overflow-hidden rounded-full bg-ivory-100/20">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-gold-500"
              />
            </div>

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
        </div>

        {/* Center Ivory Paper Stage */}
        <div className="mx-auto my-auto w-full max-w-[1320px] px-4 py-4 sm:px-8 sm:py-6 xl:px-12">
          <div className="paper-grain rounded-[14px] border border-gold-500/40 bg-ivory-100 text-brown-900 p-4 sm:p-8 lg:p-10">
            <div ref={eyebrowRef} className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
                {t("eyebrow")}
              </p>
              <Badge variant="placeholder">{t("prototypeBadge")}</Badge>
            </div>

            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Layered Visual Stack (back to front per Spec 7.3) */}
              <div className="lg:col-span-7">
                <div
                  role="img"
                  aria-label={t("sceneAlt", { product: productEn })}
                  className="relative aspect-[40/27] w-full overflow-hidden rounded-[12px] border border-ivory-300 bg-ivory-100 select-none"
                >
                  {/* 1. Background */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={assets.bg}
                    alt=""
                    onError={onAssetError}
                    className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                  />

                  {/* 2. Contact Shadow */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={shadowRef}
                    src={assets.shadow}
                    alt=""
                    onError={onAssetError}
                    className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                  />

                  {/* 3. Bowl Back */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={bowlBackRef}
                    src={assets.bowlBack}
                    alt=""
                    onError={onAssetError}
                    className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                  />

                  {/* 4. Growing Powder Mound */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={heapRef}
                    src={assets.heap}
                    alt=""
                    onError={onAssetError}
                    className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                  />

                  {/* 5. Powder Stream (SVG ribbon or sprite sheet) */}
                  <div
                    ref={streamRef}
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={
                      assets.streamSprite
                        ? {
                            backgroundImage: `url(${assets.streamSprite.url})`,
                            backgroundSize: `${assets.streamSprite.columns * 100}% auto`,
                            backgroundRepeat: "no-repeat",
                          }
                        : undefined
                    }
                  >
                    {!assets.streamSprite && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={assets.stream}
                        alt=""
                        onError={onAssetError}
                        className="h-full w-full object-contain"
                      />
                    )}
                  </div>

                  {/* 6. Resting Lid */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={lidRef}
                    src={assets.lid}
                    alt=""
                    onError={onAssetError}
                    className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                  />

                  {/* 7. Tilting Product Jar */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={jarRef}
                    src={assets.jar}
                    alt=""
                    onError={onAssetError}
                    className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                  />

                  {/* 8. Bowl Front Rim (occludes bottom of heap & stream) */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={bowlFrontRef}
                    src={assets.bowlFront}
                    alt=""
                    onError={onAssetError}
                    className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                  />

                  {/* 9. Subtle Particles (Desktop & Tablet only) */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={particlesRef}
                    src={assets.particles}
                    alt=""
                    className="hidden sm:block absolute inset-0 h-full w-full object-contain pointer-events-none"
                  />
                </div>
              </div>

              {/* Beat 4 Product Reveal Card */}
              <div ref={infoCardRef} className="lg:col-span-5 space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest-700">
                    {t("sampleProductLabel")}
                  </span>

                  <h2
                    id="pour-stage-heading"
                    lang={locale === "te" ? "te" : "en"}
                    className={
                      locale === "te"
                        ? "te-display text-2xl sm:text-4xl font-semibold text-brown-900 leading-tight"
                        : "font-display text-2xl sm:text-4xl font-medium text-brown-900 leading-tight"
                    }
                  >
                    {locale === "te" ? productTe : productEn}
                  </h2>

                  <p
                    lang={locale === "te" ? "en" : "te"}
                    className={
                      locale === "te"
                        ? "font-display text-base sm:text-lg text-brown-700"
                        : "te-display text-lg sm:text-2xl text-forest-700"
                    }
                  >
                    {locale === "te" ? productEn : productTe}
                  </p>
                </div>

                <p className="text-xs sm:text-sm text-brown-700 leading-relaxed">
                  {t("subtitle")}
                </p>

                {product && (
                  <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/75 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <PriceDisplay
                        amountPaise={activeVariant?.pricePaise}
                        demoLabel={tCat("demoPriceLabel")}
                        size="md"
                      />
                    </div>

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
                        onClick={handleAdd}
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
    </div>
  );
}
