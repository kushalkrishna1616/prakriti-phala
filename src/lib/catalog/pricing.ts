import type {
  ProductRecord,
  ProductVariantRecord,
} from "./types.ts";

export function getDefaultVariant(
  product: ProductRecord
): ProductVariantRecord | null {
  if (product.variants.length === 0) return null;
  return (
    product.variants.find((v) => v.active && v.isDefault) ??
    product.variants.find((v) => v.active) ??
    product.variants[0] ??
    null
  );
}

export function getVariantById(
  product: ProductRecord,
  variantId?: string | null
): ProductVariantRecord | null {
  if (variantId) {
    const matched = product.variants.find((v) => v.id === variantId);
    if (matched) return matched;
  }
  return getDefaultVariant(product);
}

export function getStartingDemoPricePaise(
  product: ProductRecord
): number | null {
  const prices = product.variants
    .filter((v) => v.active && typeof v.pricePaise === "number")
    .map((v) => v.pricePaise as number);
  if (prices.length === 0) return null;
  return Math.min(...prices);
}

export interface CartLineInput {
  productId: string;
  variantId: string;
  quantity: number;
}

/**
 * Computes subtotal strictly from catalog variant definitions (never trusting
 * client-supplied prices), mirroring server-side pricing rules in Spec 9.1.
 */
export function computeDemoCartSubtotalPaise(
  lines: CartLineInput[],
  catalogProducts: ProductRecord[]
): number {
  const productMap = new Map(catalogProducts.map((p) => [p.id, p]));
  let total = 0;

  for (const line of lines) {
    const product = productMap.get(line.productId);
    if (!product) continue;
    const variant = getVariantById(product, line.variantId);
    if (!variant || typeof variant.pricePaise !== "number") continue;
    const qty = Math.max(0, Math.min(10, Math.floor(line.quantity)));
    total += variant.pricePaise * qty;
  }

  return total;
}
