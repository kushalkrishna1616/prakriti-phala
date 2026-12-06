"use client";

import * as React from "react";
import { Grid2X2, Heart, Home, Search, ShoppingBag } from "lucide-react";
import { useTranslations } from "next-intl";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Link, usePathname } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Spec Section 4.4: Mobile bottom tab bar (56px + safe-area).
 * Hides on scroll down and returns on scroll up.
 */
export function MobileTabBar() {
  const t = useTranslations("mobileTab");
  const pathname = usePathname();
  const { cartCount, wishlistCount, setSearchOpen } = useStorePreview();

  const [hidden, setHidden] = React.useState(false);
  const lastY = React.useRef(0);

  React.useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 220 && y > lastY.current + 8) {
        setHidden(true);
      } else if (y < lastY.current - 8 || y < 120) {
        setHidden(false);
      }
      lastY.current = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isHome = pathname === "/";
  const isShop = pathname.startsWith("/shop") || pathname.startsWith("/product");
  const isWishlist = pathname === "/wishlist";
  const isCart = pathname === "/cart";

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-ivory-300 bg-ivory-100/95 backdrop-blur-sm transition-transform duration-300 sm:hidden",
        hidden ? "translate-y-full" : "translate-y-0"
      )}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid h-14 grid-cols-5 items-center">
        <Link
          href="/"
          className={cn(
            "relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
            isHome ? "text-forest-700" : "text-brown-700"
          )}
        >
          <Home className="h-[18px] w-[18px] stroke-[1.5]" />
          <span>{t("home")}</span>
          {isHome && (
            <span className="absolute bottom-1 h-0.5 w-6 rounded-full bg-gold-500" />
          )}
        </Link>

        <Link
          href="/shop"
          className={cn(
            "relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
            isShop ? "text-forest-700" : "text-brown-700"
          )}
        >
          <Grid2X2 className="h-[18px] w-[18px] stroke-[1.5]" />
          <span>{t("shop")}</span>
          {isShop && (
            <span className="absolute bottom-1 h-0.5 w-6 rounded-full bg-gold-500" />
          )}
        </Link>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-brown-700 cursor-pointer"
        >
          <Search className="h-[18px] w-[18px] stroke-[1.5]" />
          <span>{t("search")}</span>
        </button>

        <Link
          href="/wishlist"
          className={cn(
            "relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
            isWishlist ? "text-forest-700" : "text-brown-700"
          )}
        >
          <Heart className="h-[18px] w-[18px] stroke-[1.5]" />
          <span>{t("wishlist")}</span>
          {wishlistCount > 0 && (
            <span className="absolute right-3 top-1.5 h-4 min-w-4 rounded-full bg-forest-700 px-1 text-center text-[10px] leading-4 text-ivory-100">
              {wishlistCount}
            </span>
          )}
          {isWishlist && (
            <span className="absolute bottom-1 h-0.5 w-6 rounded-full bg-gold-500" />
          )}
        </Link>

        <Link
          href="/cart"
          className={cn(
            "relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
            isCart ? "text-forest-700" : "text-brown-700"
          )}
        >
          <ShoppingBag className="h-[18px] w-[18px] stroke-[1.5]" />
          <span>{t("cart")}</span>
          {cartCount > 0 && (
            <span className="absolute right-3 top-1.5 h-4 min-w-4 rounded-full bg-spice-600 px-1 text-center text-[10px] leading-4 text-ivory-100">
              {cartCount}
            </span>
          )}
          {isCart && (
            <span className="absolute bottom-1 h-0.5 w-6 rounded-full bg-gold-500" />
          )}
        </Link>
      </div>
    </nav>
  );
}
