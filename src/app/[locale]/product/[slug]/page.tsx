import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ProductDetailView } from "@/components/product/ProductDetailView";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const repo = getServerCatalogRepository();
  const product = await repo.getProductBySlug(slug).catch(() => null);

  if (!product) {
    notFound();
  }

  const relatedProducts = await repo
    .getRelatedProducts(product, 4)
    .catch(() => []);

  return (
    <ProductDetailView product={product} relatedProducts={relatedProducts} />
  );
}
