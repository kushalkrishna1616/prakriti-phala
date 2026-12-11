import "server-only";
import mongoose from "mongoose";
import { getStartingDemoPricePaise } from "./pricing.ts";
import type {
  CatalogFilterFacets,
  CatalogFilterOptions,
  CatalogRepository,
  CategoryRecord,
  CategorySlug,
  ProductMediaSlot,
  ProductRecord,
  ProductVariantRecord,
} from "./types.ts";
import { connectToDatabase } from "../db/mongoose.ts";
import {
  catalogFilterQuerySchema,
  productSlugSchema,
} from "../validation/catalog.ts";
import {
  CategoryModel,
  ProductModel,
  VariantModel,
} from "../../models/index.ts";

/**
 * Draft previews are strictly limited to local development.
 * Public production queries return published & compliance-reviewed items only.
 */
export function shouldIncludeDrafts(
  nodeEnv: string | undefined = process.env.NODE_ENV
): boolean {
  return nodeEnv === "development";
}

function mapCategoryDoc(doc: {
  _id: unknown;
  slug: string;
  name: { en: string; te?: string | null; teReviewStatus?: string };
  intro: { en: string; te?: string | null; teReviewStatus?: string };
  image?: string | null;
  sortOrder: number;
  visible: boolean;
  imagePlaceholderLabel?: string;
}, productCount: number): CategoryRecord {
  return {
    id: String(doc._id),
    slug: doc.slug as CategorySlug,
    name: {
      en: doc.name.en,
      te: doc.name.te ?? null,
      teReviewStatus:
        doc.name.teReviewStatus === "placeholder" ? "placeholder" : "draft",
    },
    intro: {
      en: doc.intro.en,
      te: doc.intro.te ?? null,
      teReviewStatus:
        doc.intro.teReviewStatus === "placeholder" ? "placeholder" : "draft",
    },
    sortOrder: doc.sortOrder,
    visible: doc.visible,
    productCount,
    image: doc.image ?? null,
    imagePlaceholderLabel: doc.imagePlaceholderLabel ?? "",
  };
}

function mapVariantDoc(doc: {
  _id: unknown;
  productId: unknown;
  label: string;
  grams: number;
  sku: string;
  pricePaise?: number | null;
  comparePaise?: number | null;
  stock?: number | null;
  lowStockAt?: number;
  isDefault?: boolean;
  active?: boolean;
  isDemoVariant?: boolean;
}): ProductVariantRecord {
  return {
    id: String(doc._id),
    productId: String(doc.productId),
    label: doc.label,
    grams: doc.grams,
    sku: doc.sku,
    pricePaise: typeof doc.pricePaise === "number" ? doc.pricePaise : null,
    comparePaise:
      typeof doc.comparePaise === "number" ? doc.comparePaise : null,
    stock: typeof doc.stock === "number" ? doc.stock : null,
    lowStockAt: doc.lowStockAt ?? 5,
    isDefault: Boolean(doc.isDefault),
    active: doc.active !== false,
    isDemoVariant: Boolean(doc.isDemoVariant),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProductDoc(doc: any, variants: ProductVariantRecord[]): ProductRecord {
  return {
    id: String(doc._id),
    slug: String(doc.slug),
    name: {
      en: String(doc.name?.en ?? ""),
      te: doc.name?.te ?? null,
      teReviewStatus:
        doc.name?.teReviewStatus === "placeholder" ? "placeholder" : "draft",
    },
    categorySlug: doc.categorySlug as CategorySlug,
    status: doc.status,
    isPublishedForProduction:
      doc.status === "published" && Boolean(doc.compliance?.reviewed),
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    aliases: Array.isArray(doc.aliases) ? doc.aliases : [],
    media: Array.isArray(doc.media)
      ? (doc.media as ProductMediaSlot[])
      : [],
    variants,
    content: {
      description: doc.content?.description ?? null,
      ingredients: doc.content?.ingredients ?? null,
      suggestedUse: doc.content?.suggestedUse ?? null,
      storage: doc.content?.storage ?? null,
      shelfLife: doc.content?.shelfLife ?? null,
      nutrition: doc.content?.nutrition ?? null,
      allergens: doc.content?.allergens ?? null,
      packagingNotes: doc.content?.packagingNotes ?? null,
    },
    compliance: {
      intendedUse: doc.compliance?.intendedUse ?? null,
      reviewed: Boolean(doc.compliance?.reviewed),
      licenceRef: doc.compliance?.licenceRef ?? null,
    },
    featured: Boolean(doc.featured),
    featuredPour: Boolean(doc.featuredPour),
    sortOrder: Number(doc.sortOrder ?? 0),
    seo: doc.seo
      ? {
          title: doc.seo.title ?? null,
          description: doc.seo.description ?? null,
        }
      : null,
  };
}

export class MongoCatalogRepository implements CatalogRepository {
  private buildStatusFilter() {
    if (shouldIncludeDrafts()) {
      return {
        status: mongoose.trusted({
          $in: ["draft", "published"] as Array<"draft" | "published">,
        }),
      };
    }
    return {
      status: "published" as const,
      "compliance.reviewed": true,
    };
  }

  private buildVariantFilter() {
    if (shouldIncludeDrafts()) {
      return { active: true };
    }
    return { active: true, isDemoVariant: false };
  }

  async getCategories(): Promise<CategoryRecord[]> {
    await connectToDatabase();
    const [categories, counts] = await Promise.all([
      CategoryModel.find({ visible: true }).sort({ sortOrder: 1 }).lean(),
      ProductModel.aggregate<{ _id: string; count: number }>([
        { $match: this.buildStatusFilter() },
        { $group: { _id: "$categorySlug", count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [c._id, c.count]));
    return categories.map((cat) =>
      mapCategoryDoc(cat, countMap.get(cat.slug) ?? 0)
    );
  }

  async getCategoryBySlug(slug: string): Promise<CategoryRecord | null> {
    if (!/^[a-z0-9-]+$/.test(slug)) return null;
    await connectToDatabase();
    const cat = await CategoryModel.findOne({ slug, visible: true }).lean();
    if (!cat) return null;
    const count = await ProductModel.countDocuments({
      categorySlug: slug,
      ...this.buildStatusFilter(),
    });
    return mapCategoryDoc(cat, count);
  }

  async getProducts(filters?: CatalogFilterOptions): Promise<ProductRecord[]> {
    const validated = catalogFilterQuerySchema.parse(filters ?? {});
    await connectToDatabase();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: Record<string, any> = {
      ...this.buildStatusFilter(),
    };

    if (validated.category) {
      query.categorySlug = validated.category;
    }

    if (validated.featuredOnly) {
      query.featured = true;
    }

    if (validated.search && validated.search.length > 0) {
      const safePattern = new RegExp(validated.search, "i");
      query.$or = [
        { "name.en": safePattern },
        { "name.te": safePattern },
        { slug: safePattern },
        { tags: safePattern },
        { aliases: safePattern },
      ];
    }

    const productDocs = await ProductModel.find(query)
      .sort({ sortOrder: 1 })
      .lean();

    if (productDocs.length === 0) return [];

    const productIds = productDocs.map((p) => p._id);
    const variantDocs = await VariantModel.find({
      productId: mongoose.trusted({ $in: productIds }),
      ...this.buildVariantFilter(),
    })
      .sort({ grams: 1 })
      .lean();

    const variantsByProduct = new Map<string, ProductVariantRecord[]>();
    for (const v of variantDocs) {
      const pid = String(v.productId);
      const existing = variantsByProduct.get(pid) ?? [];
      existing.push(mapVariantDoc(v));
      variantsByProduct.set(pid, existing);
    }

    let mapped = productDocs.map((doc) =>
      mapProductDoc(doc, variantsByProduct.get(String(doc._id)) ?? [])
    );

    if (validated.weightGrams) {
      mapped = mapped.filter((p) =>
        p.variants.some((v) => v.active && v.grams === validated.weightGrams)
      );
    }

    if (typeof validated.minPricePaise === "number") {
      const minP = validated.minPricePaise;
      mapped = mapped.filter((p) => {
        const start = getStartingDemoPricePaise(p);
        return start !== null && start >= minP;
      });
    }

    if (typeof validated.maxPricePaise === "number") {
      const maxP = validated.maxPricePaise;
      mapped = mapped.filter((p) => {
        const start = getStartingDemoPricePaise(p);
        return start !== null && start <= maxP;
      });
    }

    const sort = validated.sort ?? "featured";
    mapped.sort((a, b) => {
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
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

    return mapped;
  }

  async getFeaturedProducts(): Promise<ProductRecord[]> {
    const featured = await this.getProducts({ featuredOnly: true });
    if (featured.length > 0) return featured.slice(0, 4);
    const all = await this.getProducts();
    return all.slice(0, 4);
  }

  async getFeaturedPourProduct(): Promise<ProductRecord | null> {
    await connectToDatabase();
    const doc = await ProductModel.findOne({
      featuredPour: true,
      ...this.buildStatusFilter(),
    }).lean();
    if (!doc) return null;
    const variants = await VariantModel.find({
      productId: doc._id,
      ...this.buildVariantFilter(),
    })
      .sort({ grams: 1 })
      .lean();
    return mapProductDoc(doc, variants.map(mapVariantDoc));
  }

  async getProductBySlug(slug: string): Promise<ProductRecord | null> {
    const parsed = productSlugSchema.safeParse(slug);
    if (!parsed.success) return null;

    await connectToDatabase();
    const doc = await ProductModel.findOne({
      slug: parsed.data,
      ...this.buildStatusFilter(),
    }).lean();

    if (!doc) return null;

    const variants = await VariantModel.find({
      productId: doc._id,
      ...this.buildVariantFilter(),
    })
      .sort({ grams: 1 })
      .lean();

    return mapProductDoc(doc, variants.map(mapVariantDoc));
  }

  async getRelatedProducts(
    product: ProductRecord,
    limit = 4
  ): Promise<ProductRecord[]> {
    const sameCat = await this.getProducts({ category: product.categorySlug });
    return sameCat.filter((p) => p.id !== product.id).slice(0, limit);
  }

  async getFilterFacets(): Promise<CatalogFilterFacets> {
    const [categories, products] = await Promise.all([
      this.getCategories(),
      this.getProducts(),
    ]);

    const weightsSet = new Set<number>();
    const prices: number[] = [];

    for (const prod of products) {
      for (const variant of prod.variants) {
        if (variant.active) weightsSet.add(variant.grams);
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
