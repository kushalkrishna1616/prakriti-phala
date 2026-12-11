"use client";

import * as React from "react";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { PincodeChecker } from "@/components/commerce/PincodeChecker";
import { WhatsAppOrderButton } from "@/components/commerce/WhatsAppOrderButton";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import { WeightSelector } from "@/components/product/WeightSelector";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Button } from "@/components/ui/button";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Link } from "@/lib/i18n/navigation";

export function CartDrawer() {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("cartDrawer");
  const {
    currentUser,
    cartItems,
    demoSubtotalPaise,
    isCartOpen,
    setCartOpen,
    updateCartQuantity,
    updateCartVariant,
    removeFromCartPreview,
  } = useStorePreview();

  return (
    <Sheet open={isCartOpen} onOpenChange={setCartOpen}>
      <SheetContent side="right" closeLabel={t("close")} className="p-0">
        <div className="border-b border-ivory-300 px-6 py-5 pr-16">
          <SheetTitle className="font-display text-xl font-semibold text-brown-900">
            {t("title")}
          </SheetTitle>
          <SheetDescription className="mt-1 text-xs text-brown-700">
            {currentUser
              ? "Synced to your account · Order directly via WhatsApp."
              : "Guest & customer bag · Order directly via WhatsApp."}
          </SheetDescription>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cartItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-gold-500 bg-ivory-200 text-forest-700">
                <ShoppingBag className="h-6 w-6 stroke-[1.5]" />
              </div>
              <h3 className="mt-4 font-display text-lg font-medium text-brown-900">
                {t("emptyTitle")}
              </h3>
              <p className="mt-1.5 max-w-[26ch] text-sm text-brown-700">
                {t("emptyBody")}
              </p>
              <Button
                asChild
                variant="secondary"
                className="mt-6"
                onClick={() => setCartOpen(false)}
              >
                <Link href="/shop">{t("browseCatalogue")}</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-ivory-300">
              {cartItems.map(
                ({ product, variant, quantity, lineDemoTotalPaise }) => (
                  <li
                    key={`${product.id}-${variant.id}`}
                    className="flex items-start gap-3.5 py-4"
                  >
                    <Link
                      href={`/product/${product.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-dashed border-gold-500/70 bg-ivory-200 text-center text-[10px] font-semibold uppercase tracking-wider text-gold-ink"
                    >
                      {product.media.find((m) => m.url)?.url ? (
                        <OptimizedImage
                          src={product.media.find((m) => m.url)!.url!}
                          alt={product.name.en}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : product.status === "published" ? (
                        "Photo"
                      ) : (
                        "Draft"
                      )}
                    </Link>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/product/${product.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="min-w-0"
                        >
                          <p className="font-display text-sm font-semibold text-brown-900 truncate hover:text-spice-600">
                            {locale === "te" && product.name.te
                              ? product.name.te
                              : product.name.en}
                          </p>
                          <p className="text-xs text-brown-700 truncate">
                            {locale === "te"
                              ? product.name.en
                              : product.name.te ?? ""}
                          </p>
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            removeFromCartPreview(product.id, variant.id)
                          }
                          aria-label={`${t("remove")} ${product.name.en}`}
                          className="inline-flex h-11 w-11 -mt-2 -mr-2 items-center justify-center rounded-full text-brown-700 hover:bg-ivory-200 hover:text-spice-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4 stroke-[1.5]" />
                        </button>
                      </div>

                      <WeightSelector
                        variants={product.variants}
                        selectedId={variant.id}
                        onChange={(newVarId) =>
                          updateCartVariant(product.id, variant.id, newVarId)
                        }
                        compact
                        ariaLabel={`Weight for ${product.name.en}`}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-brown-700">
                        <span>{t("unitPrice")}</span>
                        <PriceDisplay
                          amountPaise={variant.pricePaise}
                          isDemo={
                            product.status !== "published" ||
                            Boolean(variant.isDemoVariant)
                          }
                          size="sm"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <QuantityStepper
                          value={quantity}
                          compact
                          label={product.name.en}
                          onChange={(nextQty) =>
                            updateCartQuantity(
                              product.id,
                              variant.id,
                              nextQty - quantity
                            )
                          }
                        />

                        <PriceDisplay
                          amountPaise={lineDemoTotalPaise}
                          isDemo={
                            product.status !== "published" ||
                            Boolean(variant.isDemoVariant)
                          }
                          size="sm"
                        />
                      </div>
                    </div>
                  </li>
                )
              )}
            </ul>
          )}
        </div>

        <div className="border-t border-ivory-300 bg-ivory-200/60 px-6 py-5 space-y-3">
          <p className="text-xs text-brown-700 leading-relaxed">
            {t("priceNotice")}
          </p>
          <PincodeChecker compact />
          <div className="flex items-center justify-between text-sm font-semibold text-brown-900">
            <span>{t("subtotal")}</span>
            <PriceDisplay amountPaise={demoSubtotalPaise} size="md" />
          </div>
          <div className="flex flex-col gap-2">
            <Button
              asChild
              variant="secondary"
              className="w-full"
              onClick={() => setCartOpen(false)}
            >
              <Link href="/cart">
                <span>{t("viewFullCart")}</span>
                <ArrowRight className="h-4 w-4 stroke-[1.5]" />
              </Link>
            </Button>
            <WhatsAppOrderButton />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
