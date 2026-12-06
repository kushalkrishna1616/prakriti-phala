"use client";

import * as React from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";

export function CartDrawer() {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("cartDrawer");
  const {
    cartItems,
    isCartOpen,
    setCartOpen,
    updateCartQuantity,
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
            {t("subtitle")}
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
            </div>
          ) : (
            <ul className="divide-y divide-ivory-300">
              {cartItems.map(({ product, quantity }) => (
                <li key={product.id} className="flex items-start gap-4 py-4">
                  <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-[10px] border border-dashed border-gold-500/70 bg-ivory-200 text-center text-[10px] font-semibold uppercase tracking-wider text-gold-ink">
                    Draft
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-semibold text-brown-900">
                          {locale === "te" && product.name.te
                            ? product.name.te
                            : product.name.en}
                        </p>
                        <p className="text-xs text-brown-700">
                          {locale === "te"
                            ? product.name.en
                            : product.name.te ?? "[Telugu spelling to confirm]"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCartPreview(product.id)}
                        aria-label={`${t("remove")} ${product.name.en}`}
                        className="inline-flex h-11 w-11 -mt-2 -mr-2 items-center justify-center rounded-full text-brown-700 hover:bg-ivory-200 hover:text-spice-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4 stroke-[1.5]" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-full border border-ivory-300 bg-ivory-200/70">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(product.id, -1)}
                          aria-label={`Decrease quantity for ${product.name.en}`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5 stroke-[1.75]" />
                        </button>
                        <span
                          aria-live="polite"
                          className="w-7 text-center text-sm font-semibold text-brown-900"
                        >
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(product.id, 1)}
                          aria-label={`Increase quantity for ${product.name.en}`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5 stroke-[1.75]" />
                        </button>
                      </div>

                      <Badge variant="placeholder">₹[PLACEHOLDER]</Badge>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-ivory-300 bg-ivory-200/60 px-6 py-5 space-y-3">
          <p className="text-xs text-brown-700 leading-relaxed">
            {t("priceNotice")}
          </p>
          <div className="flex items-center justify-between text-sm font-semibold text-brown-900">
            <span>{t("subtotal")}</span>
            <span>₹[PLACEHOLDER]</span>
          </div>
          <Button variant="primary" disabled className="w-full">
            {t("checkoutDisabled")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
