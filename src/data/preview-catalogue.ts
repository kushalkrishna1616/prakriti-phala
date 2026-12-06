import type {
  CategoryRecord,
  ProductContentRecord,
  ProductRecord,
} from "@/lib/catalog/types";

const EMPTY_CONTENT: ProductContentRecord = {
  description: null,
  ingredients: null,
  suggestedUse: null,
  storage: null,
  shelfLife: null,
  nutrition: null,
  allergens: null,
  packagingNotes: null,
};

/**
 * Development-only preview categories aligned with Spec Section 3.5 & 5.4.
 */
export const PREVIEW_CATEGORIES: CategoryRecord[] = [
  {
    id: "cat-podulu",
    slug: "podulu",
    name: {
      en: "Podulu",
      te: "పొడులు",
      teReviewStatus: "draft",
    },
    sortOrder: 1,
    visible: true,
    productCount: 11,
    imagePlaceholderLabel: "Podulu 4:5 Scenography Placeholder — Stone Bowls & Scoop",
  },
  {
    id: "cat-palukulu",
    slug: "palukulu",
    name: {
      en: "Palukulu",
      te: "పలుకులు",
      teReviewStatus: "draft",
    },
    sortOrder: 2,
    visible: true,
    productCount: 6,
    imagePlaceholderLabel: "Palukulu 4:5 Scenography Placeholder — Cane Tray & Linen",
  },
];

interface SeedSpecRow {
  en: string;
  te: string | null;
  teReviewStatus: "draft" | "placeholder";
  categorySlug: "podulu" | "palukulu";
  slug: string;
  featured?: boolean;
  featuredPour?: boolean;
}

/**
 * Exact 17 products from Spec Section 5.4.
 * All products are seeded strictly as status: "draft" with no invented prices,
 * weights, stock counts, ingredients, or health claims.
 */
const SEED_ROWS: SeedSpecRow[] = [
  {
    en: "Munaga Podi",
    te: "మునగ పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "munaga-podi",
    featured: true,
    featuredPour: true,
  },
  {
    en: "Karivepaku Podi",
    te: "కరివేపాకు పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "karivepaku-podi",
    featured: true,
  },
  {
    en: "Pappula Podi",
    te: "పప్పుల పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "pappula-podi",
  },
  {
    en: "Karam Podi",
    te: "కారం పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "karam-podi",
  },
  {
    en: "Chinthaaku Podi",
    te: "చింతాకు పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "chinthaaku-podi",
  },
  {
    en: "Nuvvula Podi",
    te: "నువ్వుల పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "nuvvula-podi",
  },
  {
    en: "Dhanyala Podi",
    te: "ధనియాల పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "dhanyala-podi",
  },
  {
    en: "Mirapa Podi",
    te: "మిరప పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "mirapa-podi",
  },
  {
    en: "Pasupu Podi",
    te: "పసుపు పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "pasupu-podi",
    featured: true,
  },
  {
    en: "Sonti Podi",
    te: "సొంటి పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "sonti-podi",
  },
  {
    en: "Vusiri Podi",
    te: "ఉసిరి పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "vusiri-podi",
  },
  {
    en: "Menthaaku",
    te: "మెంతాకు",
    teReviewStatus: "draft",
    categorySlug: "palukulu",
    slug: "menthaaku-palukulu",
    featured: true,
  },
  {
    en: "Mamidi",
    te: "మామిడి",
    teReviewStatus: "draft",
    categorySlug: "palukulu",
    slug: "mamidi-palukulu",
  },
  {
    en: "Vusiri",
    te: "ఉసిరి",
    teReviewStatus: "draft",
    categorySlug: "palukulu",
    slug: "vusiri-palukulu",
  },
  {
    en: "Alanerudu",
    te: null,
    teReviewStatus: "placeholder",
    categorySlug: "palukulu",
    slug: "alanerudu-palukulu",
  },
  {
    en: "Senku Puvulu",
    te: null,
    teReviewStatus: "placeholder",
    categorySlug: "palukulu",
    slug: "senku-puvulu-palukulu",
  },
  {
    en: "Gorintaku",
    te: "గోరింటాకు",
    teReviewStatus: "draft",
    categorySlug: "palukulu",
    slug: "gorintaku-palukulu",
  },
];

export const PREVIEW_PRODUCTS: ProductRecord[] = SEED_ROWS.map((row, idx) => ({
  id: `prod-${row.slug}`,
  slug: row.slug,
  name: {
    en: row.en,
    te: row.te,
    teReviewStatus: row.teReviewStatus,
  },
  categorySlug: row.categorySlug,
  status: "draft",
  tags: [row.categorySlug],
  aliases: [],
  media: [
    {
      id: `media-${row.slug}-front`,
      url: null,
      slot: "pouch_front",
      alt: {
        en: `${row.en} — real product photograph pending`,
        te: row.te ? `${row.te} — అసలు ఫోటో పెండింగ్` : null,
        teReviewStatus: row.teReviewStatus,
      },
    },
  ],
  variants: [],
  content: EMPTY_CONTENT,
  compliance: {
    intendedUse: null,
    reviewed: false,
    licenceRef: null,
  },
  featured: Boolean(row.featured),
  featuredPour: Boolean(row.featuredPour),
  sortOrder: idx + 1,
}));
