"use client";

import * as React from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight, Check, ShoppingBag, SkipForward } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { TornPaperEdge } from "@/components/brand/Ornaments";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { WeightSelector } from "@/components/product/WeightSelector";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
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

interface GrainSeed {
  tOffset: number;
  spreadX: number;
  spreadY: number;
  radius: number;
  alpha: number;
  tone: string;
}

const GRAIN_COUNT = 54;
const GRAIN_SEEDS: GrainSeed[] = Array.from({ length: GRAIN_COUNT }, (_, i) => {
  const pseudo = ((i * 73 + 19) % 100) / 100;
  const pseudo2 = ((i * 37 + 41) % 100) / 100;
  const tones = ["#DFBA70", "#C49A4E", "#EDD08E", "#9A7332"];
  return {
    tOffset: i / GRAIN_COUNT,
    spreadX: (pseudo - 0.5) * 26,
    spreadY: (pseudo2 - 0.5) * 14,
    radius: 1.1 + pseudo * 1.9,
    alpha: 0.45 + pseudo2 * 0.45,
    tone: tones[i % tones.length] ?? "#C49A4E",
  };
});

/**
 * Renders crisp scroll-synchronized powder particles falling along the curved
 * pour trajectory from jar lip (334, 214) into ceramic bowl center (490, 386).
 */
function renderPowderParticles(
  canvas: HTMLCanvasElement | null,
  progress: number
) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Active pour window: 0.36 to 0.78
  if (progress < 0.36 || progress > 0.78) return;

  const pourPhase = (progress - 0.36) / (0.78 - 0.36); // 0..1
  const envelope =
    pourPhase < 0.15
      ? pourPhase / 0.15
      : pourPhase > 0.85
        ? (1 - pourPhase) / 0.15
        : 1;

  for (const grain of GRAIN_SEEDS) {
    // Continuous downward stream travel driven deterministically by scroll progress
    const travel = (pourPhase * 3.4 + grain.tOffset) % 1;
    // Cubic curve from (334, 214) -> (490, 386)
    const x =
      334 +
      (490 - 334) * Math.pow(travel, 0.85) +
      grain.spreadX * (0.35 + travel * 0.85);
    const y =
      214 +
      (386 - 214) * Math.pow(travel, 1.32) +
      grain.spreadY * travel;

    ctx.beginPath();
    ctx.arc(x, y, grain.radius, 0, Math.PI * 2);
    ctx.fillStyle = grain.tone;
    ctx.globalAlpha = grain.alpha * envelope * (1 - travel * 0.25);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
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
  const scrollCueRef = React.useRef<HTMLDivElement>(null);
  const shadowRef = React.useRef<HTMLImageElement>(null);
  const lidRef = React.useRef<HTMLImageElement>(null);
  const bowlBackRef = React.useRef<HTMLImageElement>(null);
  const bowlFrontRef = React.useRef<HTMLImageElement>(null);
  const heapRef = React.useRef<HTMLImageElement>(null);
  const streamRef = React.useRef<HTMLDivElement>(null);
  const jarRef = React.useRef<HTMLImageElement>(null);
  const particlesImgRef = React.useRef<HTMLImageElement>(null);
  const particleCanvasRef = React.useRef<HTMLCanvasElement>(null);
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
          desktop: "(min-width: 1024px)",
          tablet: "(min-width: 640px) and (max-width: 1023px)",
          mobile: "(max-width: 639px)",
        },
        (ctx) => {
          const { desktop, tablet, mobile } = ctx.conditions ?? {};
          const triggerEl = mobile ? wrapperRef.current : stageRef.current;
          if (!triggerEl) return;

          const pivotOrigin = `${POUR_MANIFEST.pivotPercent.x}% ${POUR_MANIFEST.pivotPercent.y}%`;
          const spriteState = { frame: 0 };

          // 0% State: Upright jar & empty ceramic bowl clearly visible immediately
          gsap.set(
            [
              shadowRef.current,
              bowlBackRef.current,
              bowlFrontRef.current,
              lidRef.current,
              jarRef.current,
            ],
            { opacity: 1, y: 0, x: 0 }
          );
          gsap.set(jarRef.current, {
            rotation: 0,
            transformOrigin: pivotOrigin,
          });
          gsap.set(heapRef.current, {
            opacity: 0,
            scale: 0.14,
            transformOrigin: "61.25% 74%",
          });
          gsap.set(streamRef.current, {
            opacity: 0,
            clipPath: "inset(0% 0% 100% 0%)",
          });
          if (particlesImgRef.current) {
            gsap.set(particlesImgRef.current, { opacity: 0, y: -8 });
          }
          gsap.set(infoCardRef.current, { opacity: 0, y: 24 });
          gsap.set(scrollCueRef.current, { opacity: 1, y: 0 });
          gsap.set(progressBarRef.current, {
            scaleX: 0,
            transformOrigin: "left center",
          });

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: triggerEl,
              start: "top top",
              end: desktop
                ? "+=250%"
                : tablet
                  ? "+=180%"
                  : "bottom bottom",
              pin: Boolean(desktop || tablet),
              scrub: mobile ? 0.35 : 0.4,
              anticipatePin: desktop || tablet ? 1 : 0,
              invalidateOnRefresh: true,
              onToggle: (self) => {
                document.documentElement.dataset.pourActive = self.isActive
                  ? "true"
                  : "false";
                const wc = self.isActive ? "transform" : "auto";
                if (jarRef.current) jarRef.current.style.willChange = wc;
                if (streamRef.current) streamRef.current.style.willChange = wc;
              },
              onUpdate: (self) => {
                if (progressBarRef.current) {
                  progressBarRef.current.style.transform = `scaleX(${self.progress})`;
                }
                if (desktop || tablet) {
                  renderPowderParticles(
                    particleCanvasRef.current,
                    self.progress
                  );
                }
              },
            },
          });

          // 0–15%: Scroll cue fades, jar lifts gently off limestone ready to pour
          tl.to(
            scrollCueRef.current,
            { opacity: 0, y: -10, duration: 0.12 },
            0
          )
            .to(
              jarRef.current,
              { y: -18, duration: 0.15, ease: "power1.out" },
              0
            )
            .to(
              shadowRef.current,
              { opacity: 0.88, duration: 0.15 },
              0
            );

          // 15–40%: Jar tilts smoothly toward the ceramic bowl (0 -> 114 deg)
          tl.to(
            jarRef.current,
            {
              rotation: 114,
              y: -32,
              x: 10,
              duration: 0.25,
              ease: "power1.inOut",
            },
            0.15
          ).to(
            shadowRef.current,
            { x: -16, opacity: 0.72, duration: 0.25 },
            0.15
          );

          // 40–75%: Powder stream flows continuously & mound grows inside bowl
          tl.set(streamRef.current, { opacity: 1 }, 0.38)
            .to(
              streamRef.current,
              {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 0.08,
                ease: "power1.out",
              },
              0.38
            )
            .to(
              heapRef.current,
              {
                opacity: 1,
                scale: 1,
                duration: 0.34,
                ease: "power1.out",
              },
              0.41
            );

          if ((desktop || tablet) && assets.streamSprite) {
            const { frames, columns } = assets.streamSprite;
            tl.to(
              spriteState,
              {
                frame: frames - 1,
                duration: 0.34,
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
              0.4
            );
          }

          if ((desktop || tablet) && particlesImgRef.current) {
            tl.to(
              particlesImgRef.current,
              { opacity: 0.9, y: 10, duration: 0.22 },
              0.42
            ).to(
              particlesImgRef.current,
              { opacity: 0, y: 20, duration: 0.1 },
              0.66
            );
          }

          // Stream tapers cleanly off at 68–76%
          tl.to(
            streamRef.current,
            {
              clipPath: "inset(100% 0% 0% 0%)",
              opacity: 0,
              duration: 0.08,
            },
            0.68
          );

          // 75–90%: Product name, Telugu name, weight selector & CTA reveal
          tl.to(
            infoCardRef.current,
            {
              opacity: 1,
              y: 0,
              duration: 0.16,
              ease: "power2.out",
            },
            0.74
          );

          // 90–100%: Jar settles gracefully back toward upright before unpinning
          tl.to(
            jarRef.current,
            {
              rotation: 18,
              y: 0,
              x: 0,
              duration: 0.1,
              ease: "power1.out",
            },
            0.9
          ).to(
            shadowRef.current,
            { x: 0, opacity: 1, duration: 0.1 },
            0.9
          );
        }
      );

      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 180);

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
    <div ref={wrapperRef} className="relative max-sm:h-[225svh] sm:h-auto">
      <div
        ref={stageRef}
        className="max-sm:sticky max-sm:top-0 relative min-h-[100svh] w-full overflow-hidden flex flex-col justify-between bg-forest-800 text-ivory-100"
      >
        {/* Full-bleed Photorealistic Atelier Backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assets.bg}
          alt=""
          onError={onAssetError}
          className="absolute inset-0 h-full w-full object-cover object-bottom pointer-events-none select-none"
        />
        {/* Subtle edge vignette so controls & typography remain crisp */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-forest-800/70 via-forest-800/15 to-brown-900/35 pointer-events-none"
        />

        {/* Top Bar: Skip to Products + Scroll Progress + Docked Cart */}
        <div className="relative z-20 mx-auto flex w-full max-w-[1320px] items-center justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-6 xl:px-12">
          <a
            href="#categories"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-ivory-100/35 bg-forest-800/80 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-ivory-100 backdrop-blur-xs hover:bg-forest-700"
          >
            <SkipForward className="h-3.5 w-3.5 stroke-[1.75]" />
            <span>{t("skip")}</span>
          </a>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block h-1 w-28 overflow-hidden rounded-full bg-ivory-100/25">
              <div ref={progressBarRef} className="h-full w-full bg-gold-500" />
            </div>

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

        {/* Full-Screen Stage Grid */}
        <div className="relative z-10 mx-auto my-auto w-full max-w-[1320px] px-4 py-4 sm:px-8 xl:px-12">
          <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12 lg:gap-8">
            {/* Layered Jar, Stream, Particles, Mound & Ceramic Bowl */}
            <div className="lg:col-span-7">
              <div
                role="img"
                aria-label={t("sceneAlt", { product: productEn })}
                className="relative mx-auto aspect-[40/27] w-full max-w-[760px] select-none"
              >
                {/* 1. Directional Contact Shadows */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={shadowRef}
                  src={assets.shadow}
                  alt=""
                  onError={onAssetError}
                  className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                />

                {/* 2. Ceramic Bowl Back */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={bowlBackRef}
                  src={assets.bowlBack}
                  alt=""
                  onError={onAssetError}
                  className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                />

                {/* 3. Gradually Growing Powder Mound */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={heapRef}
                  src={assets.heap}
                  alt=""
                  onError={onAssetError}
                  className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                />

                {/* 4. Flowing Powder Stream */}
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

                {/* 5. Live Scroll-Driven Fine Powder Particles (Desktop/Tablet) */}
                <canvas
                  ref={particleCanvasRef}
                  width={800}
                  height={540}
                  aria-hidden="true"
                  className="hidden sm:block absolute inset-0 h-full w-full pointer-events-none"
                />

                {/* 6. Ambient Particle Layer */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={particlesImgRef}
                  src={assets.particles}
                  alt=""
                  className="hidden sm:block absolute inset-0 h-full w-full object-contain pointer-events-none"
                />

                {/* 7. Resting Brass Lid */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={lidRef}
                  src={assets.lid}
                  alt=""
                  onError={onAssetError}
                  className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                />

                {/* 8. Realistic Glass Jar with Prakriti Phala Branding */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={jarRef}
                  src={assets.jar}
                  alt=""
                  onError={onAssetError}
                  className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                />

                {/* 9. Ceramic Bowl Front Rim */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={bowlFrontRef}
                  src={assets.bowlFront}
                  alt=""
                  onError={onAssetError}
                  className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                />
              </div>
            </div>

            {/* Right Editorial Anchor & Product Reveal */}
            <div className="lg:col-span-5 relative">
              {/* Calm 0% Scroll Prompt */}
              <div
                ref={scrollCueRef}
                className="mb-3 inline-flex items-center gap-2 rounded-full border border-ivory-100/35 bg-forest-800/75 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-ivory-100 backdrop-blur-xs"
              >
                <span>{t("scrollPrompt")}</span>
                <ArrowDown className="h-3.5 w-3.5 text-gold-500 stroke-[1.75]" />
              </div>

              {/* Beat 4 Reveal Card: Clean Customer-Facing Editorial Panel */}
              <div
                ref={infoCardRef}
                className="rounded-[14px] border border-ivory-300 bg-ivory-100/95 p-5 sm:p-7 text-brown-900 shadow-lift backdrop-blur-sm space-y-4"
              >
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
                        ? "te-display text-2xl sm:text-4xl font-semibold text-brown-900 leading-tight"
                        : "font-display text-3xl sm:text-4xl font-medium text-brown-900 leading-tight"
                    }
                  >
                    {locale === "te" ? productTe : productEn}
                  </h2>
                  <p
                    lang={locale === "te" ? "en" : "te"}
                    className={
                      locale === "te"
                        ? "font-display text-base sm:text-lg text-brown-700 mt-0.5"
                        : "te-display text-lg sm:text-2xl text-forest-700 mt-0.5"
                    }
                  >
                    {locale === "te" ? productEn : productTe}
                  </p>
                </div>

                <p className="text-xs sm:text-sm text-brown-700 leading-relaxed">
                  {t("subtitle")}
                </p>

                {product && (
                  <div className="space-y-3 pt-1 border-t border-ivory-300">
                    <div className="flex items-center justify-between gap-2 pt-1">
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

        <div className="relative z-10">
          <TornPaperEdge fill="#F7F2E5" />
        </div>
      </div>
    </div>
  );
}
