import type {
  CategoryRecord,
  ProductContentRecord,
  ProductMediaSlot,
  ProductRecord,
  ProductVariantRecord,
} from "../lib/catalog/types.ts";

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
    intro: {
      en: "Traditional Indian powders staged as draft records pending confirmed brand weights, pricing, ingredients, and studio photography.",
      te: "బ్రాండ్ ధరలు, బరువులు, పదార్థాలు మరియు స్టూడియో ఫోటోలు ఖరారయ్యే వరకు డ్రాఫ్ట్ ప్రివ్యూ దశలో ఉన్న సంప్రదాయ పొడులు.",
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
    intro: {
      en: "Traditional leaf, fruit, and botanical flakes staged as draft records pending compliance review, intended use confirmation, and real photography.",
      te: "బ్రాండ్ వినియోగ నిర్ధారణ, ధరలు మరియు అసలు ఫోటోల కోసం వేచి ఉన్న సంప్రదాయ పలుకులు.",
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
  demoBasePaise: number;
  featured?: boolean;
  featuredPour?: boolean;
}

/**
 * Exact 17 products from Spec Section 5.4.
 * Every product stays status: "draft" and isPublishedForProduction: false.
 * demoBasePaise values are strictly development-only demo placeholders for
 * exercising weight selection, price filtering, sorting, and cart subtotals.
 */
const SEED_ROWS: SeedSpecRow[] = [
  {
    en: "Munaga Podi",
    te: "మునగ పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "munaga-podi",
    demoBasePaise: 18000,
    featured: true,
    featuredPour: true,
  },
  {
    en: "Karivepaku Podi",
    te: "కరివేపాకు పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "karivepaku-podi",
    demoBasePaise: 16000,
    featured: true,
  },
  {
    en: "Pappula Podi",
    te: "పప్పుల పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "pappula-podi",
    demoBasePaise: 15000,
  },
  {
    en: "Karam Podi",
    te: "కారం పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "karam-podi",
    demoBasePaise: 17000,
  },
  {
    en: "Chinthaaku Podi",
    te: "చింతాకు పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "chinthaaku-podi",
    demoBasePaise: 19000,
  },
  {
    en: "Nuvvula Podi",
    te: "నువ్వుల పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "nuvvula-podi",
    demoBasePaise: 20000,
  },
  {
    en: "Dhanyala Podi",
    te: "ధనియాల పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "dhanyala-podi",
    demoBasePaise: 16500,
  },
  {
    en: "Mirapa Podi",
    te: "మిరప పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "mirapa-podi",
    demoBasePaise: 17500,
  },
  {
    en: "Pasupu Podi",
    te: "పసుపు పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "pasupu-podi",
    demoBasePaise: 19500,
    featured: true,
  },
  {
    en: "Sonti Podi",
    te: "సొంటి పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "sonti-podi",
    demoBasePaise: 22000,
  },
  {
    en: "Vusiri Podi",
    te: "ఉసిరి పొడి",
    teReviewStatus: "draft",
    categorySlug: "podulu",
    slug: "vusiri-podi",
    demoBasePaise: 21000,
  },
  {
    en: "Menthaaku",
    te: "మెంతాకు",
    teReviewStatus: "draft",
    categorySlug: "palukulu",
    slug: "menthaaku-palukulu",
    demoBasePaise: 15500,
    featured: true,
  },
  {
    en: "Mamidi",
    te: "మామిడి",
    teReviewStatus: "draft",
    categorySlug: "palukulu",
    slug: "mamidi-palukulu",
    demoBasePaise: 18500,
  },
  {
    en: "Vusiri",
    te: "ఉసిరి",
    teReviewStatus: "draft",
    categorySlug: "palukulu",
    slug: "vusiri-palukulu",
    demoBasePaise: 20500,
  },
  {
    en: "Alanerudu",
    te: null,
    teReviewStatus: "placeholder",
    categorySlug: "palukulu",
    slug: "alanerudu-palukulu",
    demoBasePaise: 23000,
  },
  {
    en: "Senku Puvulu",
    te: null,
    teReviewStatus: "placeholder",
    categorySlug: "palukulu",
    slug: "senku-puvulu-palukulu",
    demoBasePaise: 24500,
  },
  {
    en: "Gorintaku",
    te: "గోరింటాకు",
    teReviewStatus: "draft",
    categorySlug: "palukulu",
    slug: "gorintaku-palukulu",
    demoBasePaise: 17000,
  },
];

function buildDemoVariants(
  productId: string,
  slug: string,
  basePaise: number
): ProductVariantRecord[] {
  const skuPrefix = slug.replace(/-/g, "").slice(0, 6).toUpperCase();
  return [
    {
      id: `${productId}-100g`,
      productId,
      label: "100g",
      grams: 100,
      sku: `DEMO-${skuPrefix}-100`,
      pricePaise: basePaise,
      comparePaise: null,
      stock: null,
      lowStockAt: 5,
      isDefault: true,
      active: true,
      isDemoVariant: true,
    },
    {
      id: `${productId}-250g`,
      productId,
      label: "250g",
      grams: 250,
      sku: `DEMO-${skuPrefix}-250`,
      pricePaise: Math.round((basePaise * 2.3) / 100) * 100,
      comparePaise: null,
      stock: null,
      lowStockAt: 5,
      isDefault: false,
      active: true,
      isDemoVariant: true,
    },
    {
      id: `${productId}-500g`,
      productId,
      label: "500g",
      grams: 500,
      sku: `DEMO-${skuPrefix}-500`,
      pricePaise: Math.round((basePaise * 4.3) / 100) * 100,
      comparePaise: null,
      stock: null,
      lowStockAt: 5,
      isDefault: false,
      active: true,
      isDemoVariant: true,
    },
  ];
}

function buildMediaSlots(row: SeedSpecRow): ProductMediaSlot[] {
  return [
    {
      id: `media-${row.slug}-front`,
      url: null,
      slot: "pouch_front",
      slotLabel: { en: "Pouch Front", te: "పౌచ్ ముందు" },
      alt: {
        en: `${row.en} pouch front — real photograph pending`,
        te: row.te ? `${row.te} పౌచ్ ముందు — అసలు ఫోటో పెండింగ్` : null,
        teReviewStatus: row.teReviewStatus,
      },
    },
    {
      id: `media-${row.slug}-bowl`,
      url: null,
      slot: "bowl_loose",
      slotLabel: { en: "Loose in Bowl", te: "గిన్నెలో దృశ్యం" },
      alt: {
        en: `${row.en} in stoneware bowl — real photograph pending`,
        te: row.te ? `${row.te} గిన్నెలో — అసలు ఫోటో పెండింగ్` : null,
        teReviewStatus: row.teReviewStatus,
      },
    },
    {
      id: `media-${row.slug}-lifestyle`,
      url: null,
      slot: "lifestyle",
      slotLabel: { en: "Still Life", te: "అమరిక చిత్రం" },
      alt: {
        en: `${row.en} kitchen still life — real photograph pending`,
        te: row.te ? `${row.te} వంటగది దృశ్యం — అసలు ఫోటో పెండింగ్` : null,
        teReviewStatus: row.teReviewStatus,
      },
    },
    {
      id: `media-${row.slug}-label`,
      url: null,
      slot: "label_back",
      slotLabel: { en: "Label & Back", te: "లేబుల్ వివరాలు" },
      alt: {
        en: `${row.en} back label — real photograph pending`,
        te: row.te ? `${row.te} వెనుక లేబుల్ — అసలు ఫోటో పెండింగ్` : null,
        teReviewStatus: row.teReviewStatus,
      },
    },
  ];
}

export const PREVIEW_PRODUCTS: ProductRecord[] = SEED_ROWS.map((row, idx) => {
  const id = `prod-${row.slug}`;
  return {
    id,
    slug: row.slug,
    name: {
      en: row.en,
      te: row.te,
      teReviewStatus: row.teReviewStatus,
    },
    categorySlug: row.categorySlug,
    status: "draft",
    isPublishedForProduction: false,
    tags: [row.categorySlug],
    aliases: [],
    media: buildMediaSlots(row),
    variants: buildDemoVariants(id, row.slug, row.demoBasePaise),
    content: EMPTY_CONTENT,
    compliance: {
      intendedUse: null,
      reviewed: false,
      licenceRef: null,
    },
    featured: Boolean(row.featured),
    featuredPour: Boolean(row.featuredPour),
    sortOrder: idx + 1,
  };
});
