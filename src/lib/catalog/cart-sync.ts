import type { CartLineInput } from "./pricing.ts";

export interface GuestSyncPayload {
  cartLines: CartLineInput[];
  wishlistProductIds: string[];
  syncedAt: null;
  mode: "local-preview";
}

/**
 * Merges incoming cart line additions cleanly (capping per-line quantity at 10).
 * Prepared for future authenticated MongoDB cart synchronization.
 */
export function mergeCartLines(
  existing: CartLineInput[],
  incoming: CartLineInput[]
): CartLineInput[] {
  const map = new Map<string, CartLineInput>();

  for (const line of [...existing, ...incoming]) {
    if (!line.productId || !line.variantId) continue;
    const key = `${line.productId}::${line.variantId}`;
    const prev = map.get(key);
    const qty = Math.max(
      1,
      Math.min(10, (prev?.quantity ?? 0) + Math.floor(line.quantity))
    );
    map.set(key, {
      productId: line.productId,
      variantId: line.variantId,
      quantity: qty,
    });
  }

  return Array.from(map.values());
}

export function buildGuestSyncPayload(
  cartLines: CartLineInput[],
  wishlistProductIds: string[]
): GuestSyncPayload {
  return {
    cartLines,
    wishlistProductIds,
    syncedAt: null,
    mode: "local-preview",
  };
}
