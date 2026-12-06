import {
  PREVIEW_CATEGORIES,
  PREVIEW_PRODUCTS,
} from "@/data/preview-catalogue";
import type {
  CatalogFilterOptions,
  CatalogRepository,
  CategoryRecord,
  ProductRecord,
} from "@/lib/catalog/types";

/**
 * Development-only preview repository backed by the specification's 17 draft products.
 * Replace this implementation with MongoDB/Mongoose queries in Phase 2.
 */
class PreviewCatalogRepository implements CatalogRepository {
  async getCategories(): Promise<CategoryRecord[]> {
    return PREVIEW_CATEGORIES.filter((c) => c.visible).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }

  async getProducts(filters?: CatalogFilterOptions): Promise<ProductRecord[]> {
    let list = [...PREVIEW_PRODUCTS];

    if (filters?.category) {
      list = list.filter((item) => item.categorySlug === filters.category);
    }

    if (filters?.featuredOnly) {
      list = list.filter((item) => item.featured);
    }

    if (filters?.search && filters.search.trim().length > 0) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.name.en.toLowerCase().includes(q) ||
          (item.name.te?.toLowerCase().includes(q) ?? false) ||
          item.slug.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getFeaturedProducts(): Promise<ProductRecord[]> {
    const featured = PREVIEW_PRODUCTS.filter((p) => p.featured);
    return (featured.length > 0 ? featured : PREVIEW_PRODUCTS.slice(0, 4)).slice(
      0,
      4
    );
  }

  async getFeaturedPourProduct(): Promise<ProductRecord | null> {
    return (
      PREVIEW_PRODUCTS.find((p) => p.featuredPour) ?? PREVIEW_PRODUCTS[0] ?? null
    );
  }

  async getProductBySlug(slug: string): Promise<ProductRecord | null> {
    return PREVIEW_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
}

const previewCatalogRepository = new PreviewCatalogRepository();

export function getCatalogRepository(): CatalogRepository {
  return previewCatalogRepository;
}
