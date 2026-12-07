"use client";

import * as React from "react";
import { ArrowRight, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { getStartingDemoPricePaise } from "@/lib/catalog/pricing";
import { Link } from "@/lib/i18n/navigation";
import type { ProductRecord } from "@/lib/catalog/types";

export function WishlistDrawer({ products }: { products: ProductRecord[] }) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("wishlistDrawer");
  const {
    wishlistIds,
    isWishlistOpen,
    setWishlistOpen,
    toggleWishlistPreview,
    moveWishlistToCart,
  } = useStorePreview();

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <Sheet open={isWishlistOpen} onOpenChange={setWishlistOpen}>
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
          {savedProducts.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-gold-500 bg-ivory-200 text-forest-700">
                <Heart className="h-6 w-6 stroke-[1.5]" />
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
              {savedProducts.map((item) => (
                <li key={item.id} className="py-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={() => setWishlistOpen(false)}
                      className="min-w-0 flex-1"
                    >
                      <p className="font-display text-sm font-semibold text-brown-900 truncate hover:text-spice-600">
                        {locale === "te" && item.name.te
                          ? item.name.te
                          : item.name.en}
                      </p>
                      <p className="text-xs text-brown-700 truncate">
                        {locale === "te"
                          ? item.name.en
                          : item.name.te ?? "[Telugu spelling to confirm]"}
                      </p>
                      <div className="mt-1.5">
                        <PriceDisplay
                          amountPaise={getStartingDemoPricePaise(item)}
                          isDemo={item.status !== "published"}
                          prefix="From"
                          size="sm"
                        />
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        toggleWishlistPreview(
                          item.id,
                          `${item.name.en} removed from wishlist`
                        )
                      }
                      aria-label={`Remove ${item.name.en}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-700 hover:bg-ivory-200 hover:text-spice-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4 stroke-[1.5]" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      moveWishlistToCart(
                        item,
                        `${item.name.en} moved to bag`
                      )
                    }
                    className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-full bg-spice-600 px-4 text-xs font-semibold text-ivory-100 hover:bg-spice-700 cursor-pointer"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 stroke-[1.75]" />
                    <span>{t("moveToCart")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-ivory-300 bg-ivory-200/60 px-6 py-4">
          <Button
            asChild
            variant="secondary"
            className="w-full"
            onClick={() => setWishlistOpen(false)}
          >
            <Link href="/wishlist">
              <span>{t("viewFullWishlist")}</span>
              <ArrowRight className="h-4 w-4 stroke-[1.5]" />
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
