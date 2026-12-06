import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ProductDetailView } from "@/components/product/ProductDetailView";
import { getCatalogRepository } from "@/lib/catalog/repository";

export async function generateStaticParams() {
  const products = await getCatalogRepository().getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const repo = getCatalogRepository();
  const product = await repo.getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = await repo.getRelatedProducts(product, 4);

  return (
    <ProductDetailView product={product} relatedProducts={relatedProducts} />
  );
}
