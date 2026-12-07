"use client";

import * as React from "react";
import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { ProductCard } from "@/components/product/ProductCard";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";

export default function WishlistPage() {
  const t = useTranslations("wishlistPage");
  const { currentUser, wishlistIds, catalogProducts } = useStorePreview();

  const savedProducts = catalogProducts.filter((p) =>
    wishlistIds.includes(p.id)
  );

  return (
    <div className="bg-ivory-100 py-10 sm:py-16">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12">
        <div className="border-b border-ivory-300 pb-6 space-y-2">
          <Badge variant={currentUser ? "forest" : "placeholder"}>
            {currentUser ? "Synced Account Wishlist" : t("previewBadge")}
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-brown-900">
            {t("title")}
          </h1>
          <p className="max-w-[58ch] text-sm sm:text-base text-brown-700">
            {t("subtitle")}
          </p>
        </div>

        {savedProducts.length === 0 ? (
          <div className="mt-10 rounded-[14px] border border-ivory-300 bg-ivory-200/60 p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-gold-500 bg-ivory-100 text-forest-700">
              <Heart className="h-6 w-6 stroke-[1.5]" />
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
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {savedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="wishlist"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
