import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CatalogBrowser } from "@/components/catalogue/CatalogBrowser";
import { JsonLd } from "@/components/seo/JsonLd";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";
import { buildLocalizedMetadata, getSiteBaseUrl } from "@/lib/seo/metadata";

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
    pathname: "/shop",
    title:
      lang === "te"
        ? "అన్ని ఉత్పత్తులు | ప్రకృతి ఫల"
        : "Shop All Podulu & Palukulu | Prakriti Phala",
    description:
      lang === "te"
        ? "ప్రకృతి ఫల సంప్రదాయ పొడులు మరియు పలుకుల పూర్తి కేటలాగ్."
        : "Browse our full collection of traditional Indian Podulu and Palukulu packs.",
  });
}

export default async function ShopAllPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  setRequestLocale(locale);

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
      ? "సంప్రదాయ పద్ధతిలో తయారుచేసిన భారతీయ పొడులు మరియు పలుకుల పూర్తి సేకరణను చూడండి."
      : "Browse our handcrafted traditional Indian Podulu and Palukulu, verified and updated live.";

  const baseUrl = getSiteBaseUrl();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: lang === "te" ? "హోమ్" : "Home",
              item: `${baseUrl}/${lang}`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: lang === "te" ? "కొనుగోలు" : "Shop",
              item: `${baseUrl}/${lang}/shop`,
            },
          ],
        }}
      />
      <CatalogBrowser
        products={products}
        facets={facets}
        headingEn="All Traditional Varieties"
        headingTe="సంప్రదాయ రకాలు"
        introText={introText}
      />
    </>
  );
}
