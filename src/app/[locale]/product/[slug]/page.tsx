import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ProductDetailView } from "@/components/product/ProductDetailView";
import { JsonLd } from "@/components/seo/JsonLd";
import { getDefaultVariant } from "@/lib/catalog/pricing";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";
import { buildLocalizedMetadata, getSiteBaseUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const lang = locale === "te" ? "te" : "en";
  const repo = getServerCatalogRepository();
  const product = await repo.getProductBySlug(slug).catch(() => null);

  if (!product) {
    return buildLocalizedMetadata({
      locale: lang,
      pathname: `/product/${slug}`,
      title: "Product Not Found | Prakriti Phala",
      description: "Browse traditional Indian Podulu and Palukulu.",
      noindex: true,
    });
  }

  const primaryTitle =
    product.seo?.title?.trim() ||
    (lang === "te" && product.name.te
      ? `${product.name.te} (${product.name.en}) | ప్రకృతి ఫల`
      : `${product.name.en}${product.name.te ? ` (${product.name.te})` : ""} | Prakriti Phala`);

  const primaryDescription =
    product.seo?.description?.trim() ||
    (lang === "te"
      ? `${product.name.te ?? product.name.en} — ప్రకృతి ఫల నుండి సంప్రదాయ భారతీయ ${product.categorySlug}.`
      : `${product.name.en} — Traditional Indian ${product.categorySlug} from Prakriti Phala. Check live weight options and WhatsApp ordering.`);

  const primaryImage = product.media.find((m) => Boolean(m.url))?.url ?? null;

  return buildLocalizedMetadata({
    locale: lang,
    pathname: `/product/${product.slug}`,
    title: primaryTitle,
    description: primaryDescription,
    imageUrl: primaryImage,
    noindex: product.status !== "published",
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const lang = locale === "te" ? "te" : "en";
  setRequestLocale(locale);

  const repo = getServerCatalogRepository();
  const product = await repo.getProductBySlug(slug).catch(() => null);

  if (!product) {
    notFound();
  }

  const relatedProducts = await repo
    .getRelatedProducts(product, 4)
    .catch(() => []);

  const baseUrl = getSiteBaseUrl();
  const defaultVariant = getDefaultVariant(product);
  const imageUrls = product.media
    .map((m) => m.url)
    .filter((u): u is string => Boolean(u));

  const offerPrices = product.variants
    .map((v) => v.pricePaise)
    .filter((p): p is number => typeof p === "number" && p > 0);
  const hasRealOffers =
    product.status === "published" && offerPrices.length > 0;
  const anyInStock = product.variants.some(
    (v) => v.active !== false && (v.stock === null || v.stock > 0)
  );

  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name:
      lang === "te" && product.name.te ? product.name.te : product.name.en,
    alternateName: product.name.te ?? undefined,
    url: `${baseUrl}/${lang}/product/${product.slug}`,
    sku: defaultVariant?.sku ?? undefined,
    brand: {
      "@type": "Brand",
      name: "Prakriti Phala",
    },
    ...(imageUrls.length > 0 ? { image: imageUrls } : {}),
    ...(product.seo?.description ? { description: product.seo.description } : {}),
    ...(hasRealOffers
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "INR",
            lowPrice: (Math.min(...offerPrices) / 100).toFixed(2),
            highPrice: (Math.max(...offerPrices) / 100).toFixed(2),
            offerCount: offerPrices.length,
            availability: anyInStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            url: `${baseUrl}/${lang}/product/${product.slug}`,
          },
        }
      : {}),
  };

  return (
    <>
      <JsonLd data={productJsonLd} />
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
              name: product.categorySlug,
              item: `${baseUrl}/${lang}/shop/${product.categorySlug}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name:
                lang === "te" && product.name.te
                  ? product.name.te
                  : product.name.en,
              item: `${baseUrl}/${lang}/product/${product.slug}`,
            },
          ],
        }}
      />
      <ProductDetailView product={product} relatedProducts={relatedProducts} />
    </>
  );
}
