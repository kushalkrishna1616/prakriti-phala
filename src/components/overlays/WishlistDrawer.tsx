"use client";

import * as React from "react";
import { Heart, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import type { ProductRecord } from "@/lib/catalog/types";

export function WishlistDrawer({ products }: { products: ProductRecord[] }) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("wishlistDrawer");
  const { wishlistIds, isWishlistOpen, setWishlistOpen, toggleWishlistPreview } =
    useStorePreview();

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
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-4"
                >
                  <a
                    href={`#product-${item.slug}`}
                    onClick={() => setWishlistOpen(false)}
                    className="min-w-0 flex-1"
                  >
                    <p className="font-display text-sm font-semibold text-brown-900 truncate">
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
                      <Badge variant="placeholder">₹[PLACEHOLDER]</Badge>
                    </div>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      toggleWishlistPreview(
                        item.id,
                        `${item.name.en} removed from saved preview`
                      )
                    }
                    aria-label={`Remove ${item.name.en}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-700 hover:bg-ivory-200 hover:text-spice-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4 stroke-[1.5]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
