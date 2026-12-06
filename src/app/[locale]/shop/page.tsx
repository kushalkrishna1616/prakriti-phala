import { setRequestLocale } from "next-intl/server";
import { CatalogBrowser } from "@/components/catalogue/CatalogBrowser";
import { getCatalogRepository } from "@/lib/catalog/repository";

export default async function ShopAllPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const repo = getCatalogRepository();
  const [products, facets] = await Promise.all([
    repo.getProducts(),
    repo.getFilterFacets(),
  ]);

  const introText =
    locale === "te"
      ? "అన్ని 17 సంప్రదాయ పొడులు మరియు పలుకులు. బరువులు మరియు ధరలు దశ 2 అభివృద్ధి ప్రివ్యూ కోసం ఉదాహరణ విలువలతో చూపబడుతున్నాయి."
      : "Browse all 17 traditional Podulu and Palukulu varieties. Pack weights and demo prices are development-preview placeholders pending brand confirmation.";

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
