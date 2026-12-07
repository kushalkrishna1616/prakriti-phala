import { setRequestLocale } from "next-intl/server";
import { BrandStorySection } from "@/components/home/BrandStorySection";
import { CategoryShowcase } from "@/components/home/CategoryShowcase";
import { FaqSection } from "@/components/home/FaqSection";
import { HeroSection } from "@/components/home/HeroSection";
import { ProductCataloguePreview } from "@/components/home/ProductCataloguePreview";
import { ReviewsEmptySection } from "@/components/home/ReviewsEmptySection";
import { RevealSection } from "@/components/motion/RevealSection";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const repo = getServerCatalogRepository();
  const [categories, allProducts, featuredProducts] = await Promise.all([
    repo.getCategories().catch(() => []),
    repo.getProducts().catch(() => []),
    repo.getFeaturedProducts().catch(() => []),
  ]);

  return (
    <>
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
