import { setRequestLocale } from "next-intl/server";
import { BrandStorySection } from "@/components/home/BrandStorySection";
import { CategoryShowcase } from "@/components/home/CategoryShowcase";
import { FaqSection } from "@/components/home/FaqSection";
import { HeroSection } from "@/components/home/HeroSection";
import { ProductCataloguePreview } from "@/components/home/ProductCataloguePreview";
import { ReviewsEmptySection } from "@/components/home/ReviewsEmptySection";
import { RevealSection } from "@/components/motion/RevealSection";
import { PourScroll } from "@/components/pour/PourScroll.client";
import { getCatalogRepository } from "@/lib/catalog/repository";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const repo = getCatalogRepository();
  const [categories, allProducts, featuredProducts, featuredPourProduct] =
    await Promise.all([
      repo.getCategories(),
      repo.getProducts(),
      repo.getFeaturedProducts(),
      repo.getFeaturedPourProduct(),
    ]);

  return (
    <>
      <HeroSection />
      <PourScroll product={featuredPourProduct} />
      <RevealSection>
        <CategoryShowcase categories={categories} products={allProducts} />
      </RevealSection>
      <RevealSection>
        <ProductCataloguePreview
          featuredProducts={featuredProducts}
          allProducts={allProducts}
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
