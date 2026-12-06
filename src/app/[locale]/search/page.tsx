import { setRequestLocale } from "next-intl/server";
import { CatalogBrowser } from "@/components/catalogue/CatalogBrowser";
import { getCatalogRepository } from "@/lib/catalog/repository";

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const initialQuery =
    typeof resolvedSearch.q === "string" ? resolvedSearch.q : "";

  const repo = getCatalogRepository();
  const [products, facets] = await Promise.all([
    repo.getProducts(),
    repo.getFilterFacets(),
  ]);

  const introText =
    locale === "te"
      ? "ఇంగ్లీష్ లేదా తెలుగు పేర్లతో అన్ని 17 డ్రాఫ్ట్ ఉత్పత్తులలో శోధించండి."
      : "Search across all 17 draft varieties by English name, Telugu name, or category.";

  return (
    <CatalogBrowser
      products={products}
      facets={facets}
      initialQuery={initialQuery}
      headingEn="Search Catalogue"
      headingTe="ఉత్పత్తుల శోధన"
      introText={introText}
    />
  );
}
