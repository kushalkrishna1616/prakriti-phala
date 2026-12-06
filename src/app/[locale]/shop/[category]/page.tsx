import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CatalogBrowser } from "@/components/catalogue/CatalogBrowser";
import { getCatalogRepository } from "@/lib/catalog/repository";
import type { CategorySlug } from "@/lib/catalog/types";

export async function generateStaticParams() {
  const categories = await getCatalogRepository().getCategories();
  return categories.map((cat) => ({ category: cat.slug }));
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; category: string }>;
}) {
  const { locale, category } = await params;
  setRequestLocale(locale);

  const repo = getCatalogRepository();
  const categoryRecord = await repo.getCategoryBySlug(category);

  if (!categoryRecord) {
    notFound();
  }

  const [products, facets] = await Promise.all([
    repo.getProducts(),
    repo.getFilterFacets(),
  ]);

  return (
    <CatalogBrowser
      products={products}
      facets={facets}
      lockedCategory={categoryRecord.slug as CategorySlug}
      headingEn={categoryRecord.name.en}
      headingTe={categoryRecord.name.te ?? categoryRecord.name.en}
      introText={
        locale === "te" && categoryRecord.intro.te
          ? categoryRecord.intro.te
          : categoryRecord.intro.en
      }
    />
  );
}
