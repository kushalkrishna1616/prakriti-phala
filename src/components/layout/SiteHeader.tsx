"use client";

import * as React from "react";
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { PrakritiLogo } from "@/components/brand/PrakritiLogo";
import { LanguageToggle } from "@/components/layout/LanguageToggle";
import { MegaMenu } from "@/components/layout/MegaMenu";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Link } from "@/lib/i18n/navigation";
import type { ProductRecord } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

interface SiteHeaderProps {
  products: ProductRecord[];
}

export function SiteHeader({ products }: SiteHeaderProps) {
  const t = useTranslations("nav");
  const {
    currentUser,
    cartCount,
    wishlistCount,
    setCartOpen,
    setWishlistOpen,
    setSearchOpen,
  } = useStorePreview();

  const [scrolled, setScrolled] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const [megaOpen, setMegaOpen] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const lastScrollY = React.useRef(0);
  const hoverTimer = React.useRef<number | null>(null);

  React.useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const pourActive = document.documentElement.dataset.pourActive === "true";
      setScrolled(y > 8);
      if (pourActive) {
        setHidden(true);
        setMegaOpen(false);
      } else if (y > 140 && y > lastScrollY.current + 6) {
        setHidden(true);
        setMegaOpen(false);
      } else if (y < lastScrollY.current - 6 || y < 80) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMegaOpen(false);
      }
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [setSearchOpen]);

  const openMegaWithIntent = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setMegaOpen(true), 120);
  };

  const closeMegaWithDelay = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setMegaOpen(false), 140);
  };

  return (
    <header
      onMouseLeave={closeMegaWithDelay}
      className={cn(
        "sticky top-0 z-40 w-full bg-ivory-100/95 backdrop-blur-sm transition-transform duration-300",
        scrolled ? "border-b border-ivory-300" : "border-b border-transparent",
        hidden && !megaOpen ? "-translate-y-full" : "translate-y-0"
      )}
    >
      <div className="mx-auto flex max-w-[1320px] items-center justify-between px-4 sm:px-8 xl:px-12 h-16 md:h-[72px] lg:h-20">
        {/* Left: Hamburger (mobile) / Logo (tablet & desktop) */}
        <div className="flex items-center gap-2 lg:gap-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={t("menu")}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 md:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5 stroke-[1.5]" />
          </button>

          <Link
            href="/"
            className="hidden md:inline-flex items-center rounded-md py-1"
            aria-label="Prakriti Phala Home"
          >
            <PrakritiLogo tone="forestOnIvory" />
          </Link>
        </div>

        {/* Mobile Centered Logo */}
        <Link
          href="/"
          className="md:hidden inline-flex items-center"
          aria-label="Prakriti Phala Home"
        >
          <PrakritiLogo tone="forestOnIvory" compact showSeal={false} />
        </Link>

        {/* Desktop Centre Nav (>=1024px) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-brown-900"
        >
          <div
            onMouseEnter={openMegaWithIntent}
            className="relative flex items-center"
          >
            <button
              type="button"
              aria-expanded={megaOpen}
              onClick={() => setMegaOpen((prev) => !prev)}
              className="quiet-link-underline min-h-[44px] inline-flex items-center gap-1 px-1 hover:text-spice-600 cursor-pointer"
            >
              {t("shop")}
            </button>
          </div>
          <Link
            href="/shop/podulu"
            onClick={() => setMegaOpen(false)}
            className="quiet-link-underline min-h-[44px] inline-flex items-center px-1 hover:text-spice-600"
          >
            {t("podulu")}
          </Link>
          <Link
            href="/shop/palukulu"
            onClick={() => setMegaOpen(false)}
            className="quiet-link-underline min-h-[44px] inline-flex items-center px-1 hover:text-spice-600"
          >
            {t("palukulu")}
          </Link>
          <Link
            href="/#our-story"
            className="quiet-link-underline min-h-[44px] inline-flex items-center px-1 hover:text-spice-600"
          >
            {t("ourStory")}
          </Link>
          <Link
            href="/#faq"
            className="quiet-link-underline min-h-[44px] inline-flex items-center px-1 hover:text-spice-600"
          >
            {t("faq")}
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label={t("search")}
            className="hidden sm:inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 cursor-pointer"
          >
            <Search className="h-[18px] w-[18px] stroke-[1.5]" />
          </button>

          <div className="hidden lg:block">
            <LanguageToggle />
          </div>

          <button
            type="button"
            onClick={() => setWishlistOpen(true)}
            aria-label={t("wishlist")}
            className="relative hidden lg:inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 cursor-pointer"
          >
            <Heart className="h-[18px] w-[18px] stroke-[1.5]" />
            {wishlistCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-forest-700 px-1 text-[10px] font-semibold text-ivory-100">
                {wishlistCount}
              </span>
            )}
          </button>

          <Link
            href={currentUser ? "/account" : "/login"}
            aria-label={currentUser ? currentUser.name || t("account") : t("account")}
            className="relative hidden lg:inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 cursor-pointer"
          >
            <User className="h-[18px] w-[18px] stroke-[1.5]" />
            {currentUser && (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-forest-700"
              />
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={t("cart")}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 cursor-pointer"
          >
            <ShoppingBag className="h-[18px] w-[18px] stroke-[1.5]" />
            {cartCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-spice-600 px-1 text-[10px] font-semibold text-ivory-100">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={t("menu")}
            className="hidden md:inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-full text-brown-900 hover:bg-ivory-200 cursor-pointer"
          >
            <Menu className="h-5 w-5 stroke-[1.5]" />
          </button>
        </div>
      </div>

      {/* Desktop MegaMenu */}
      <MegaMenu
        open={megaOpen}
        products={products}
        onClose={() => setMegaOpen(false)}
      />

      {/* Mobile & Tablet Drawer Navigation */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" closeLabel={t("closeMenu")} className="p-6">
          <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
          <SheetDescription className="sr-only">
            {t("featuredMenuCaption")}
          </SheetDescription>

          <div className="pr-10">
            <PrakritiLogo tone="forestOnIvory" compact />
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setSearchOpen(true);
            }}
            className="mt-6 flex h-12 w-full items-center gap-3 rounded-[8px] border border-ivory-300 bg-ivory-200 px-3.5 text-sm text-brown-700 cursor-pointer"
          >
            <Search className="h-4 w-4 stroke-[1.5]" />
            <span>{t("searchPlaceholder")}</span>
          </button>

          <nav className="mt-6 flex flex-col divide-y divide-ivory-300 overflow-y-auto">
            <Link
              href="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 font-display text-lg font-medium text-brown-900 hover:text-spice-600"
            >
              {t("allProducts")}
            </Link>
            <Link
              href="/shop/podulu"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 font-display text-lg font-medium text-brown-900 hover:text-spice-600"
            >
              {t("allPodulu")}
            </Link>
            <Link
              href="/shop/palukulu"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 font-display text-lg font-medium text-brown-900 hover:text-spice-600"
            >
              {t("allPalukulu")}
            </Link>
            <Link
              href="/wishlist"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 font-display text-lg font-medium text-brown-900 hover:text-spice-600"
            >
              {t("wishlist")} ({wishlistCount})
            </Link>
            <Link
              href="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 font-display text-lg font-medium text-brown-900 hover:text-spice-600"
            >
              {t("cart")} ({cartCount})
            </Link>
            <Link
              href="/#our-story"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 font-display text-lg font-medium text-brown-900 hover:text-spice-600"
            >
              {t("ourStory")}
            </Link>
            <Link
              href="/#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 font-display text-lg font-medium text-brown-900 hover:text-spice-600"
            >
              {t("faq")}
            </Link>
            <Link
              href={currentUser ? "/account" : "/login"}
              onClick={() => setMobileMenuOpen(false)}
              className="py-3.5 text-left font-display text-lg font-medium text-brown-900 hover:text-spice-600"
            >
              {currentUser
                ? `${t("account")} · ${currentUser.name || currentUser.email}`
                : t("account")}
            </Link>
          </nav>

          <div className="mt-auto pt-6 border-t border-ivory-300 flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.12em] text-brown-700 font-semibold">
              Language
            </span>
            <LanguageToggle />
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
