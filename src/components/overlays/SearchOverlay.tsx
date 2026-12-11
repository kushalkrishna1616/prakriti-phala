"use client";

import * as React from "react";
import { ArrowRight, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Link, useRouter } from "@/lib/i18n/navigation";
import type { ProductRecord } from "@/lib/catalog/types";

export function SearchOverlay({ products }: { products: ProductRecord[] }) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("nav");
  const router = useRouter();
  const { isSearchOpen, setSearchOpen } = useStorePreview();
  const [query, setQuery] = React.useState("");

  const results = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products
      .filter(
        (p) =>
          p.name.en.toLowerCase().includes(q) ||
          (p.name.te?.toLowerCase().includes(q) ?? false) ||
          p.slug.toLowerCase().includes(q) ||
          p.categorySlug.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  return (
    <Sheet open={isSearchOpen} onOpenChange={setSearchOpen}>
      <SheetContent side="right" closeLabel={t("closeMenu")} className="p-0">
        <div className="border-b border-ivory-300 px-6 py-5 pr-16">
          <SheetTitle className="font-display text-xl font-semibold text-brown-900">
            {t("search")}
          </SheetTitle>
          <SheetDescription className="mt-1 text-xs text-brown-700">
            {t("searchPreviewNotice")}
          </SheetDescription>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brown-700 stroke-[1.5]"
              aria-hidden="true"
            />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("search")}
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="secondary" className="w-full" size="sm">
            {t("viewAllResults")}
          </Button>
        </form>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {results.length === 0 ? (
            <p className="py-8 text-center text-sm text-brown-700">
              No matching varieties found.
            </p>
          ) : (
            <ul className="divide-y divide-ivory-300">
              {results.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between gap-3 py-3.5 hover:bg-ivory-200/60 rounded-[8px] px-2 -mx-2"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-brown-900 truncate">
                        {locale === "te" && item.name.te
                          ? item.name.te
                          : item.name.en}
                      </p>
                      <p className="text-xs text-brown-700 truncate">
                        {locale === "te"
                          ? item.name.en
                          : item.name.te
                            ? `${item.name.te} · `
                            : ""}
                        {item.categorySlug}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.status !== "published" && (
                        <Badge variant="placeholder">Draft</Badge>
                      )}
                      <ArrowRight className="h-4 w-4 text-gold-ink stroke-[1.5]" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
