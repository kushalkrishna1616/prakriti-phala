import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { BrandStorySection } from "@/components/home/BrandStorySection";
import { CategoryShowcase } from "@/components/home/CategoryShowcase";
import { FaqSection } from "@/components/home/FaqSection";
import { HeroSection } from "@/components/home/HeroSection";
import { ProductCataloguePreview } from "@/components/home/ProductCataloguePreview";
import { ReviewsEmptySection } from "@/components/home/ReviewsEmptySection";
import { RevealSection } from "@/components/motion/RevealSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";
import { buildLocalizedMetadata, getSiteBaseUrl } from "@/lib/seo/metadata";
import { getPublicStorefrontSettings } from "@/lib/settings/storefront-settings";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  return buildLocalizedMetadata({
    locale: lang,
    pathname: "",
    title:
      lang === "te"
        ? "ప్రకృతి ఫల (Prakriti Phala) — సంప్రదాయ భారతీయ పొడులు మరియు పలుకులు"
        : "Prakriti Phala (ప్రకృతి ఫల) — Traditional Indian Podulu & Palukulu",
    description:
      lang === "te"
        ? "సంప్రదాయ భారతీయ పొడులు (Podulu) మరియు పలుకులు (Palukulu) నేరుగా WhatsApp ద్వారా ఆర్డర్ చేయండి. కర్ణాటక, తమిళనాడు & ఆంధ్రప్రదేశ్ డెలివరీ."
        : "Shop traditional Indian powders (Podulu) and dried flakes (Palukulu) handcrafted by Prakriti Phala. Direct WhatsApp ordering with PIN validation across KA, TN & AP.",
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  setRequestLocale(locale);

  const repo = getServerCatalogRepository();
  const [categories, allProducts, featuredProducts, storefront] = await Promise.all([
    repo.getCategories().catch(() => []),
    repo.getProducts().catch(() => []),
    repo.getFeaturedProducts().catch(() => []),
    getPublicStorefrontSettings().catch(() => null),
  ]);

  const baseUrl = getSiteBaseUrl();
  const organizationJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Prakriti Phala",
    alternateName: "ప్రకృతి ఫల",
    url: `${baseUrl}/${lang}`,
  };
  if (storefront?.storeDetails.supportEmail) {
    organizationJsonLd.email = storefront.storeDetails.supportEmail;
  }
  if (storefront?.storeDetails.registeredAddress) {
    organizationJsonLd.address = storefront.storeDetails.registeredAddress;
  }

  return (
    <>
      <JsonLd data={organizationJsonLd} />
      {/* PourScroll animation temporarily postponed; preserved in src/components/pour/ */}
      <HeroSection />
      <RevealSection>
        <CategoryShowcase categories={categories} products={allProducts} />
      </RevealSection>
      <RevealSection>
        <ProductCataloguePreview
          featuredProducts={featuredProducts}
          allProducts={allProducts}
          categories={categories}
        />
      </RevealSection>
      <RevealSection>
        <BrandStorySection />
      </RevealSection>
      <RevealSection>
        <ReviewsEmptySection />
      </RevealSection>
      <RevealSection>
        <FaqSection />
      </RevealSection>
    </>
  );
}
