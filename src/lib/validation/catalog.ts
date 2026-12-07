import { z } from "zod";

/**
 * Escapes special regex characters and strips leading Mongo operator tokens
 * to prevent regex DoS and NoSQL injection on search strings.
 */
export function sanitizeSearchQuery(raw: string): string {
  return raw
    .replace(/[$^{}()*+?.|[\]\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export const categorySlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9-]+$/, "Invalid category slug format");

export const catalogSortSchema = z.enum([
  "featured",
  "price-asc",
  "price-desc",
  "name-asc",
  "newest",
]);

export const productSlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(96)
  .regex(/^[a-z0-9-]+$/, "Invalid product slug format");

export const catalogFilterQuerySchema = z
  .object({
    category: categorySlugSchema.optional(),
    featuredOnly: z.boolean().optional(),
    search: z
      .string()
      .max(100)
      .transform(sanitizeSearchQuery)
      .optional(),
    weightGrams: z.number().int().positive().max(10000).optional(),
    minPricePaise: z.number().int().nonnegative().max(10000000).optional(),
    maxPricePaise: z.number().int().nonnegative().max(10000000).optional(),
    sort: catalogSortSchema.optional(),
  })
  .strict();

export type ValidatedCatalogFilter = z.infer<typeof catalogFilterQuerySchema>;
