import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CatalogBrowser } from "@/components/catalogue/CatalogBrowser";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";
import type { CategorySlug } from "@/lib/catalog/types";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; category: string }>;
}) {
  const { locale, category } = await params;
  setRequestLocale(locale);

  const repo = getServerCatalogRepository();
  const categoryRecord = await repo.getCategoryBySlug(category).catch(() => null);

  if (!categoryRecord) {
    notFound();
  }

  const [products, facets] = await Promise.all([
    repo.getProducts().catch(() => []),
    repo
      .getFilterFacets()
      .catch(() => ({
        categories: [],
        weightsGrams: [],
        minPricePaise: 0,
        maxPricePaise: 0,
      })),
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
