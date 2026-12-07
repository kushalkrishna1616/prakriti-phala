"use client";

import * as React from "react";
import { MapPin, ShoppingBag, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { WhatsAppOrderButton } from "@/components/commerce/WhatsAppOrderButton";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import { WeightSelector } from "@/components/product/WeightSelector";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/lib/i18n/navigation";

export default function CartPage() {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("cartPage");
  const {
    currentUser,
    cartItems,
    demoSubtotalPaise,
    updateCartQuantity,
    updateCartVariant,
    removeFromCartPreview,
    clearCartPreview,
  } = useStorePreview();

  const [pincode, setPincode] = React.useState("");
  const [pincodeChecked, setPincodeChecked] = React.useState(false);

  return (
    <div className="bg-ivory-100 py-10 sm:py-16">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12">
        <div className="border-b border-ivory-300 pb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Badge variant={currentUser ? "forest" : "placeholder"}>
              {currentUser
                ? "Synced Account Bag · Server-Validated Prices"
                : "WhatsApp Ordering · Server-Validated Prices"}
            </Badge>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-brown-900">
              {t("title")}
            </h1>
            <p className="max-w-[58ch] text-sm sm:text-base text-brown-700">
              {t("subtitle")}
            </p>
          </div>
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={clearCartPreview}
              className="self-start text-xs font-semibold uppercase tracking-[0.12em] text-spice-600 hover:underline cursor-pointer"
            >
              {t("clearBag")}
            </button>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="mt-10 rounded-[14px] border border-ivory-300 bg-ivory-200/60 p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-gold-500 bg-ivory-100 text-forest-700">
              <ShoppingBag className="h-6 w-6 stroke-[1.5]" />
            </div>
            <h2 className="font-display text-xl font-medium text-brown-900">
              {t("emptyTitle")}
            </h2>
            <p className="mx-auto max-w-[40ch] text-sm text-brown-700">
              {t("emptyBody")}
            </p>
            <Button asChild variant="primary">
              <Link href="/shop">{t("browseBtn")}</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Line Items */}
            <ul className="lg:col-span-8 divide-y divide-ivory-300 border-t border-b border-ivory-300">
              {cartItems.map(
                ({ product, variant, quantity, lineDemoTotalPaise }) => (
                  <li
                    key={`${product.id}-${variant.id}`}
                    className="flex flex-col sm:flex-row sm:items-center gap-4 py-6"
                  >
                    <Link
                      href={`/product/${product.slug}`}
                      className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-dashed border-gold-500/70 bg-ivory-200 text-[11px] font-semibold uppercase tracking-wider text-gold-ink"
                    >
                      {product.media.find((m) => m.url)?.url ? (
                        <img
                          src={product.media.find((m) => m.url)!.url!}
                          alt={product.name.en}
                          className="h-full w-full object-cover"
                        />
                      ) : product.status === "published" ? (
                        "Photo"
                      ) : (
                        "Draft"
                      )}
                    </Link>

                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Link
                            href={`/product/${product.slug}`}
                            className="font-display text-lg font-semibold text-brown-900 hover:text-spice-600"
                          >
                            {locale === "te" && product.name.te
                              ? product.name.te
                              : product.name.en}
                          </Link>
                          <p className="text-xs text-brown-700">
                            {locale === "te"
                              ? product.name.en
                              : product.name.te ??
                                "[Telugu spelling to confirm]"}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5 text-xs text-brown-700">
                            <span>{t("unitPrice")}</span>
                            <PriceDisplay amountPaise={variant.pricePaise} size="sm" />
                            <span>· {variant.label}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeFromCartPreview(product.id, variant.id)
                          }
                          aria-label={`${t("remove")} ${product.name.en}`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-700 hover:bg-ivory-200 hover:text-spice-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4 stroke-[1.5]" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <WeightSelector
                          variants={product.variants}
                          selectedId={variant.id}
                          onChange={(newVarId) =>
                            updateCartVariant(product.id, variant.id, newVarId)
                          }
                          compact
                          ariaLabel={`Weight for ${product.name.en}`}
                        />

                        <div className="flex items-center gap-4">
                          <QuantityStepper
                            value={quantity}
                            label={product.name.en}
                            onChange={(nextQty) =>
                              updateCartQuantity(
                                product.id,
                                variant.id,
                                nextQty - quantity
                              )
                            }
                          />

                          <div className="text-right">
                            <span className="block text-[10px] uppercase tracking-wider text-brown-700">
                              {t("lineSubtotal")}
                            </span>
                            <PriceDisplay
                              amountPaise={lineDemoTotalPaise}
                              size="md"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                )
              )}
            </ul>

            {/* Order Summary (Sticky Right) */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-[14px] border border-ivory-300 bg-ivory-200/65 p-6 space-y-5">
                <h2 className="font-display text-xl font-semibold text-brown-900">
                  {t("summaryHeading")}
                </h2>

                <div className="space-y-2.5 text-sm border-b border-ivory-300 pb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-brown-700">{t("subtotal")}</span>
                    <PriceDisplay amountPaise={demoSubtotalPaise} size="md" />
                  </div>
                  <div className="flex items-center justify-between text-brown-700">
                    <span>{t("shippingLabel")}</span>
                    <span>To be confirmed on WhatsApp</span>
                  </div>
                  <div className="flex items-center justify-between text-brown-700">
                    <span>{t("taxLabel")}</span>
                    <span>[PLACEHOLDER]</span>
                  </div>
                </div>

                {/* Pincode Check Placeholder */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setPincodeChecked(true);
                  }}
                  className="space-y-2"
                >
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                    <MapPin className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>{t("pincodeLabel")}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      value={pincode}
                      onChange={(e) => {
                        setPincode(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        );
                        setPincodeChecked(false);
                      }}
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength={6}
                      placeholder="500001"
                      className="h-11 bg-ivory-100"
                    />
                    <Button type="submit" variant="secondary" size="sm">
                      {t("checkBtn")}
                    </Button>
                  </div>
                  {pincodeChecked && (
                    <p className="text-xs text-brown-700">
                      {t("pincodeResult")}
                    </p>
                  )}
                </form>

                <p className="text-xs text-brown-700 leading-relaxed">
                  {t("demoNotice")}
                </p>

                <WhatsAppOrderButton />
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
