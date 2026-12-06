export type ProductStatus = "draft" | "published" | "archived";

export type CategorySlug = "podulu" | "palukulu";

export interface BilingualText {
  en: string;
  te: string | null;
  teReviewStatus?: "draft" | "placeholder";
}

export interface CategoryRecord {
  id: string;
  slug: CategorySlug;
  name: BilingualText;
  sortOrder: number;
  visible: boolean;
  productCount: number;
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
  tags: string[];
  aliases: string[];
  media: Array<{
    id: string;
    url: string | null;
    alt: BilingualText;
    slot: "pouch_front" | "bowl_loose" | "lifestyle" | "label_back";
  }>;
  variants: ProductVariantRecord[];
  content: ProductContentRecord;
  compliance: ProductComplianceRecord;
  featured: boolean;
  featuredPour: boolean;
  sortOrder: number;
}

export interface CatalogFilterOptions {
  category?: CategorySlug;
  featuredOnly?: boolean;
  search?: string;
}

/**
 * Repository contract designed for seamless swap from the Phase 1 preview
 * dataset to MongoDB/Mongoose collections in Phase 2.
 */
export interface CatalogRepository {
  getCategories(): Promise<CategoryRecord[]>;
  getProducts(filters?: CatalogFilterOptions): Promise<ProductRecord[]>;
  getFeaturedProducts(): Promise<ProductRecord[]>;
  getFeaturedPourProduct(): Promise<ProductRecord | null>;
  getProductBySlug(slug: string): Promise<ProductRecord | null>;
}
