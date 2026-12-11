export type ProductStatus = "draft" | "published" | "archived";

export type CategorySlug = string;

export type CatalogSortOption =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "name-asc"
  | "newest";

export interface BilingualText {
  en: string;
  te: string | null;
  teReviewStatus?: "draft" | "placeholder";
}

export interface CategoryRecord {
  id: string;
  slug: CategorySlug;
  name: BilingualText;
  intro: BilingualText;
  sortOrder: number;
  visible: boolean;
  productCount: number;
  image?: string | null;
  imagePlaceholderLabel: string;
}

export interface ProductVariantRecord {
  id: string;
  productId: string;
  label: string;
  grams: number;
  sku: string;
  pricePaise: number | null;
  comparePaise: number | null;
  stock: number | null;
  lowStockAt: number;
  isDefault: boolean;
  active: boolean;
  /** True for Phase 1-2 development preview variants before brand confirmation */
  isDemoVariant: boolean;
}

export interface ProductMediaSlot {
  id: string;
  url: string | null;
  publicId?: string | null;
  alt: BilingualText;
  slot: "pouch_front" | "bowl_loose" | "lifestyle" | "label_back" | "gallery";
  slotLabel: BilingualText;
}

export interface ProductContentRecord {
  description: BilingualText | null;
  ingredients: BilingualText | null;
  suggestedUse: BilingualText | null;
  storage: BilingualText | null;
  shelfLife: BilingualText | null;
  nutrition: BilingualText | null;
  allergens: BilingualText | null;
  packagingNotes: BilingualText | null;
}

export interface ProductComplianceRecord {
  intendedUse: string | null;
  reviewed: boolean;
  licenceRef: string | null;
}

export interface ProductRecord {
  id: string;
  slug: string;
  name: BilingualText;
  categorySlug: CategorySlug;
  status: ProductStatus;
  isPublishedForProduction: boolean;
  tags: string[];
  aliases: string[];
  media: ProductMediaSlot[];
  variants: ProductVariantRecord[];
  content: ProductContentRecord;
  compliance: ProductComplianceRecord;
  featured: boolean;
  featuredPour: boolean;
  sortOrder: number;
  seo?: {
    title: string | null;
    description: string | null;
  } | null;
}

export interface CatalogFilterOptions {
  category?: CategorySlug;
  featuredOnly?: boolean;
  search?: string;
  weightGrams?: number;
  minPricePaise?: number;
  maxPricePaise?: number;
  sort?: CatalogSortOption;
}

export interface CatalogFilterFacets {
  categories: CategoryRecord[];
  weightsGrams: number[];
  minPricePaise: number;
  maxPricePaise: number;
}

/**
 * Repository contract designed for seamless swap from the Phase 2 preview
 * dataset to MongoDB/Mongoose collections in later backend phases.
 */
export interface CatalogRepository {
  getCategories(): Promise<CategoryRecord[]>;
  getCategoryBySlug(slug: string): Promise<CategoryRecord | null>;
  getProducts(filters?: CatalogFilterOptions): Promise<ProductRecord[]>;
  getFeaturedProducts(): Promise<ProductRecord[]>;
  getFeaturedPourProduct(): Promise<ProductRecord | null>;
  getProductBySlug(slug: string): Promise<ProductRecord | null>;
  getRelatedProducts(
    product: ProductRecord,
    limit?: number
  ): Promise<ProductRecord[]>;
  getFilterFacets(): Promise<CatalogFilterFacets>;
}
