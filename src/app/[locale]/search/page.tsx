import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CatalogBrowser } from "@/components/catalogue/CatalogBrowser";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";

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
    pathname: "/search",
    title: lang === "te" ? "వెతకండి | ప్రకృతి ఫల" : "Search | Prakriti Phala",
    description: "Search traditional Indian Podulu and Palukulu.",
    noindex: true,
  });
}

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

  const repo = getServerCatalogRepository();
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

  const introText =
    locale === "te"
      ? "ఇంగ్లీష్ లేదా తెలుగు పేర్లతో ఉత్పత్తులలో శోధించండి."
      : "Search across traditional Podulu and Palukulu varieties by English name, Telugu name, or category.";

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
