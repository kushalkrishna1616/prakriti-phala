import { z } from "zod";
import { categorySlugSchema, productSlugSchema } from "./catalog.ts";
import { whatsappSettingsSchema } from "./orders.ts";

export function slugifyText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

const optionalTrimmedString = z
  .string()
  .trim()
  .max(2000)
  .nullable()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null));

export const adminMediaItemSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    url: z
      .string()
      .trim()
      .url("Invalid image URL")
      .refine(
        (u) => u.startsWith("https://"),
        "Product images must use HTTPS URLs"
      )
      .nullable(),
    publicId: optionalTrimmedString,
    slot: z
      .enum(["pouch_front", "bowl_loose", "lifestyle", "label_back", "gallery"])
      .default("gallery"),
    altEn: z.string().trim().max(240).optional().default(""),
    altTe: z.string().trim().max(240).nullable().optional().default(null),
  })
  .strict();

export const adminVariantInputSchema = z
  .object({
    id: z.string().trim().optional(),
    label: z.string().trim().min(1, "Weight label is required").max(40),
    grams: z.number().int().min(1, "Weight grams must be at least 1g").max(50000),
    sku: z
      .string()
      .trim()
      .min(2, "SKU is required")
      .max(64)
      .transform((s) => s.toUpperCase()),
    pricePaise: z
      .number()
      .int("Price must be integer paise")
      .min(0, "Price cannot be negative")
      .max(10_000_000)
      .nullable(),
    comparePaise: z
      .number()
      .int()
      .min(0)
      .max(10_000_000)
      .nullable()
      .optional()
      .default(null),
    stock: z
      .number()
      .int("Stock must be a whole number")
      .min(0, "Stock cannot be negative")
      .max(1_000_000)
      .nullable(),
    lowStockAt: z.number().int().min(0).max(10000).default(5),
    isDefault: z.boolean().default(false),
    active: z.boolean().default(true),
    isDemoVariant: z.boolean().default(false),
  })
  .strict();

export const adminProductPayloadSchema = z
  .object({
    nameEn: z.string().trim().min(2, "Product name is required").max(120),
    nameTe: z.string().trim().min(1, "Telugu name is required").max(160),
    slug: productSlugSchema.optional(),
    categorySlug: categorySlugSchema,
    status: z.enum(["draft", "published", "archived"]).default("draft"),
    featured: z.boolean().default(false),
    sortOrder: z.number().int().min(0).max(10000).default(0),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
    aliases: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    media: z.array(adminMediaItemSchema).max(10).default([]),
    variants: z
      .array(adminVariantInputSchema)
      .min(1, "At least one weight variant is required")
      .max(20),
    descriptionEn: optionalTrimmedString,
    descriptionTe: optionalTrimmedString,
    ingredientsEn: optionalTrimmedString,
    ingredientsTe: optionalTrimmedString,
    suggestedUseEn: optionalTrimmedString,
    suggestedUseTe: optionalTrimmedString,
    storageEn: optionalTrimmedString,
    storageTe: optionalTrimmedString,
    shelfLifeEn: optionalTrimmedString,
    shelfLifeTe: optionalTrimmedString,
    allergensEn: optionalTrimmedString,
    allergensTe: optionalTrimmedString,
    intendedUse: optionalTrimmedString,
    licenceRef: optionalTrimmedString,
    complianceReviewed: z.boolean().default(false),
  })
  .strict()
  .superRefine((data, ctx) => {
    const skus = data.variants.map((v) => v.sku.toUpperCase());
    if (new Set(skus).size !== skus.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Duplicate variant SKUs are not allowed within the same product.",
        path: ["variants"],
      });
    }

    if (data.status === "published") {
      if (!data.complianceReviewed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Compliance verification must be checked before publishing a product.",
          path: ["complianceReviewed"],
        });
      }
      if (!data.media.some((m) => Boolean(m.url))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "At least one uploaded product photo is required before publishing.",
          path: ["media"],
        });
      }
      if (!data.descriptionEn || !data.ingredientsEn || !data.storageEn || !data.shelfLifeEn || !data.intendedUse) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Verified description, ingredients, intended use, storage instructions, and shelf life are required before publishing.",
          path: ["descriptionEn"],
        });
      }
      const hasSellableVariant = data.variants.some(
        (v) =>
          v.active &&
          !v.isDemoVariant &&
          typeof v.pricePaise === "number" &&
          v.pricePaise > 0 &&
          typeof v.stock === "number"
      );
      if (!hasSellableVariant) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "At least one active non-demo variant with selling price (> ₹0) and verified stock count is required to publish.",
          path: ["variants"],
        });
      }
    }
  });

export const adminCategoryPayloadSchema = z
  .object({
    slug: categorySlugSchema.optional(),
    nameEn: z.string().trim().min(2, "Category name is required").max(80),
    nameTe: optionalTrimmedString,
    introEn: z.string().trim().min(2, "Category intro is required").max(400),
    introTe: optionalTrimmedString,
    image: z
      .string()
      .trim()
      .url("Invalid category image URL")
      .refine((u) => u.startsWith("https://"), "Image URL must be HTTPS")
      .nullable()
      .optional()
      .default(null),
    sortOrder: z.number().int().min(0).max(1000).default(0),
    visible: z.boolean().default(true),
  })
  .strict();

export const adminInventoryUpdateSchema = z
  .object({
    variantId: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{24}$/i, "Invalid variant ID"),
    stock: z
      .number()
      .int("Stock must be a whole number")
      .min(0, "Stock cannot be negative")
      .max(1_000_000),
    lowStockAt: z.number().int().min(0).max(10000).optional(),
    active: z.boolean().optional(),
    reason: z.string().trim().max(200).optional().default("Manual inventory update"),
  })
  .strict();

export const adminOrderUpdateSchema = z
  .object({
    orderId: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{24}$/i, "Invalid order ID"),
    status: z.enum([
      "pending_payment",
      "paid",
      "packed",
      "shipped",
      "out_for_delivery",
      "delivered",
      "cancelled",
      "refunded",
    ]),
    courier: optionalTrimmedString,
    trackingNo: optionalTrimmedString,
  })
  .strict();

const optionalPolicyText = z
  .string()
  .trim()
  .max(6000)
  .nullable()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null));

export const adminPolicyPagesSchema = z
  .object({
    aboutEn: optionalPolicyText,
    aboutTe: optionalPolicyText,
    shippingEn: optionalPolicyText,
    shippingTe: optionalPolicyText,
    returnsEn: optionalPolicyText,
    returnsTe: optionalPolicyText,
    privacyEn: optionalPolicyText,
    privacyTe: optionalPolicyText,
    termsEn: optionalPolicyText,
    termsTe: optionalPolicyText,
  })
  .strict();

export const adminSettingsSchema = z
  .object({
    announcementEnabled: z.boolean(),
    announcementEn: z.string().trim().min(1).max(200),
    announcementTe: z.string().trim().min(1).max(240),
    freeShippingThresholdPaise: z.number().int().min(0).max(10_000_000).nullable(),
    flatRatePaise: z.number().int().min(0).max(1_000_000).nullable(),
    gstInclusive: z.boolean().nullable(),
    gstRatePercent: z.number().min(0).max(40).nullable(),
    fssaiNumber: optionalTrimmedString,
    gstin: optionalTrimmedString,
    registeredAddress: optionalTrimmedString,
    supportEmail: optionalTrimmedString,
    whatsappUrl: optionalTrimmedString,
    policies: adminPolicyPagesSchema.optional(),
    whatsappOrdering: whatsappSettingsSchema.optional(),
  })
  .strict();
