import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import {
  DM_Sans,
  Fraunces,
  Noto_Sans_Telugu,
  Noto_Serif_Telugu,
} from "next/font/google";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { CartDrawer } from "@/components/overlays/CartDrawer";
import { ChatWidget } from "@/components/overlays/ChatWidget";
import { SearchOverlay } from "@/components/overlays/SearchOverlay";
import { WhatsAppContactButton } from "@/components/overlays/WhatsAppContactButton";
import { WishlistDrawer } from "@/components/overlays/WishlistDrawer";
import { QuickViewModal } from "@/components/product/QuickViewModal";
import { StorePreviewProvider } from "@/components/providers/StorePreviewProvider";
import { getCurrentUser } from "@/lib/auth/rbac";
import { getUserValidatedCart } from "@/lib/catalog/cart-service";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";
import { getValidatedUserWishlist } from "@/lib/catalog/wishlist-service";
import { connectToDatabase } from "@/lib/db/mongoose";
import { routing } from "@/lib/i18n/routing";
import { getWhatsAppPublicSettings } from "@/lib/orders/whatsapp-order-service";
import { SettingModel } from "@/models/index";

export const dynamic = "force-dynamic";

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
  axes: ["SOFT", "opsz"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-dm-sans",
});

const notoSerifTelugu = Noto_Serif_Telugu({
  subsets: ["telugu"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-noto-serif-telugu",
});

const notoSansTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-noto-sans-telugu",
});

export const metadata: Metadata = {
  title: "Prakriti Phala (ప్రకృతి ఫల) — Traditional Indian Podulu & Palukulu",
  description:
    "Prakriti Phala: traditional Indian powders (Podulu) and flakes (Palukulu) handcrafted for the modern kitchen.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const repo = getServerCatalogRepository();
  const [messages, products, categories, initialUser, settingsDoc, whatsappSettings] = await Promise.all([
    getMessages(),
    repo.getProducts().catch((err: unknown) => {
      console.error(
        "Layout catalog fetch failed:",
        err instanceof Error ? err.message : "Unknown error"
      );
      return [];
    }),
    repo.getCategories().catch(() => []),
    getCurrentUser().catch((err: unknown) => {
      console.error(
        "Layout session fetch failed:",
        err instanceof Error ? err.message : "Unknown error"
      );
      return null;
    }),
    connectToDatabase()
      .then(() => SettingModel.findOne({ key: "global" }).select("announcementBar").lean())
      .catch(() => null),
    getWhatsAppPublicSettings().catch(() => null),
  ]);

  const announcement = settingsDoc?.announcementBar
    ? {
        enabled: Boolean(settingsDoc.announcementBar.enabled),
        en: settingsDoc.announcementBar.en ?? "",
        te: settingsDoc.announcementBar.te ?? "",
      }
    : null;

  const [initialServerCart, initialServerWishlist] = initialUser
    ? await Promise.all([
        getUserValidatedCart(initialUser.id)
          .then((cart) => ({ lines: cart.lines, subtotalPaise: cart.subtotalPaise }))
          .catch(() => null),
        getValidatedUserWishlist(initialUser.id).catch(() => null),
      ])
    : [null, null];

  return (
    <html
      lang={locale}
      data-locale={locale}
      className={`${fraunces.variable} ${dmSans.variable} ${notoSerifTelugu.variable} ${notoSansTelugu.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-ivory-100 text-brown-900">
        <NextIntlClientProvider messages={messages}>
          <StorePreviewProvider
            key={initialUser?.id ?? "guest"}
            products={products}
            categories={categories}
            whatsappSettings={whatsappSettings}
            initialUser={initialUser}
            initialServerCart={initialServerCart}
            initialServerWishlist={initialServerWishlist}
          >
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ivory-100 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brown-900"
            >
              Skip to main content
            </a>

            <AnnouncementBar announcement={announcement} />
            <SiteHeader products={products} categories={categories} />

            <main id="main-content" className="flex-1">
              {children}
            </main>

            <SiteFooter />
            <MobileTabBar />
            <WhatsAppContactButton />
            <ChatWidget />
            <CartDrawer />
            <WishlistDrawer products={products} />
            <SearchOverlay products={products} />
            <QuickViewModal />
          </StorePreviewProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
