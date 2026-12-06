import { setRequestLocale } from "next-intl/server";
import { CatalogBrowser } from "@/components/catalogue/CatalogBrowser";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";

export const dynamic = "force-dynamic";

export default async function ShopAllPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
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
      ? "అన్ని 17 సంప్రదాయ పొడులు మరియు పలుకులు. బరువులు మరియు ధరలు అభివృద్ధి ప్రివ్యూ కోసం డెమో విలువలతో చూపబడుతున్నాయి."
      : "Browse all traditional Podulu and Palukulu varieties backed by MongoDB Atlas. Unverified products remain hidden in production until brand review.";

  return (
    <CatalogBrowser
      products={products}
      facets={facets}
      headingEn="All Traditional Varieties"
      headingTe="అన్ని 17 రకాలు"
      introText={introText}
    />
  );
}
