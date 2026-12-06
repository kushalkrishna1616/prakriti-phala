import {
  PREVIEW_CATEGORIES,
  PREVIEW_PRODUCTS,
} from "../../data/preview-catalogue.ts";
import { getStartingDemoPricePaise } from "./pricing.ts";
import type {
  CatalogFilterFacets,
  CatalogFilterOptions,
  CatalogRepository,
  CategoryRecord,
  ProductRecord,
} from "./types.ts";

/**
 * Development-only preview repository backed by the specification's 17 draft products.
 * Replace this implementation with MongoDB/Mongoose queries in later backend phases.
 */
class PreviewCatalogRepository implements CatalogRepository {
  async getCategories(): Promise<CategoryRecord[]> {
    return PREVIEW_CATEGORIES.filter((c) => c.visible).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }

  async getCategoryBySlug(slug: string): Promise<CategoryRecord | null> {
    return (
      PREVIEW_CATEGORIES.find((c) => c.visible && c.slug === slug) ?? null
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

    if (filters?.weightGrams) {
      list = list.filter((item) =>
        item.variants.some(
          (v) => v.active && v.grams === filters.weightGrams
        )
      );
    }

    if (typeof filters?.minPricePaise === "number") {
      const minP = filters.minPricePaise;
      list = list.filter((item) => {
        const start = getStartingDemoPricePaise(item);
        return start !== null && start >= minP;
      });
    }

    if (typeof filters?.maxPricePaise === "number") {
      const maxP = filters.maxPricePaise;
      list = list.filter((item) => {
        const start = getStartingDemoPricePaise(item);
        return start !== null && start <= maxP;
      });
    }

    if (filters?.search && filters.search.trim().length > 0) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.name.en.toLowerCase().includes(q) ||
          (item.name.te?.toLowerCase().includes(q) ?? false) ||
          item.slug.toLowerCase().includes(q) ||
          item.categorySlug.toLowerCase().includes(q) ||
          item.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          item.aliases.some((alias) => alias.toLowerCase().includes(q))
      );
    }

    const sort = filters?.sort ?? "featured";
    list.sort((a, b) => {
      if (sort === "price-asc") {
        const pa = getStartingDemoPricePaise(a) ?? Number.MAX_SAFE_INTEGER;
        const pb = getStartingDemoPricePaise(b) ?? Number.MAX_SAFE_INTEGER;
        return pa - pb || a.sortOrder - b.sortOrder;
      }
      if (sort === "price-desc") {
        const pa = getStartingDemoPricePaise(a) ?? 0;
        const pb = getStartingDemoPricePaise(b) ?? 0;
        return pb - pa || a.sortOrder - b.sortOrder;
      }
      if (sort === "name-asc") {
        return a.name.en.localeCompare(b.name.en);
      }
      if (sort === "newest") {
        return b.sortOrder - a.sortOrder;
      }
      // featured default: featured items first, then sortOrder
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

    return list;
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

  async getRelatedProducts(
    product: ProductRecord,
    limit = 4
  ): Promise<ProductRecord[]> {
    return PREVIEW_PRODUCTS.filter(
      (p) => p.categorySlug === product.categorySlug && p.id !== product.id
    )
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .slice(0, limit);
  }

  async getFilterFacets(): Promise<CatalogFilterFacets> {
    const categories = await this.getCategories();
    const weightsSet = new Set<number>();
    const prices: number[] = [];

    for (const prod of PREVIEW_PRODUCTS) {
      for (const variant of prod.variants) {
        if (!variant.active) continue;
        weightsSet.add(variant.grams);
      }
      const start = getStartingDemoPricePaise(prod);
      if (start !== null) prices.push(start);
    }

    return {
      categories,
      weightsGrams: Array.from(weightsSet).sort((a, b) => a - b),
      minPricePaise: prices.length > 0 ? Math.min(...prices) : 0,
      maxPricePaise: prices.length > 0 ? Math.max(...prices) : 0,
    };
  }
}

const previewCatalogRepository = new PreviewCatalogRepository();

export function getCatalogRepository(): CatalogRepository {
  return previewCatalogRepository;
}
