import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CatalogBrowser } from "@/components/catalogue/CatalogBrowser";
import { JsonLd } from "@/components/seo/JsonLd";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";
import type { CategorySlug } from "@/lib/catalog/types";
import { buildLocalizedMetadata, getSiteBaseUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; category: string }>;
}): Promise<Metadata> {
  const { locale, category } = await params;
  const lang = locale === "te" ? "te" : "en";
  const repo = getServerCatalogRepository();
  const categoryRecord = await repo.getCategoryBySlug(category).catch(() => null);
  if (!categoryRecord) {
    return buildLocalizedMetadata({
      locale: lang,
      pathname: `/shop/${category}`,
      title: "Category Not Found | Prakriti Phala",
      description: "Browse traditional Indian Podulu and Palukulu.",
      noindex: true,
    });
  }

  const name =
    lang === "te" && categoryRecord.name.te
      ? `${categoryRecord.name.te} (${categoryRecord.name.en})`
      : categoryRecord.name.en;
  const intro =
    lang === "te" && categoryRecord.intro.te
      ? categoryRecord.intro.te
      : categoryRecord.intro.en;

  return buildLocalizedMetadata({
    locale: lang,
    pathname: `/shop/${categoryRecord.slug}`,
    title: `${name} | Prakriti Phala`,
    description: intro,
    imageUrl: categoryRecord.image ?? null,
  });
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; category: string }>;
}) {
  const { locale, category } = await params;
  const lang = locale === "te" ? "te" : "en";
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
            {
              "@type": "ListItem",
              position: 3,
              name:
                lang === "te" && categoryRecord.name.te
                  ? categoryRecord.name.te
                  : categoryRecord.name.en,
              item: `${baseUrl}/${lang}/shop/${categoryRecord.slug}`,
            },
          ],
        }}
      />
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
    </>
  );
}
