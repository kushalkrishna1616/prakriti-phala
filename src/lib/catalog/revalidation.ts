import { revalidatePath } from "next/cache";

/**
 * Purges Next.js Route/Layout caches across EN & TE storefront pages
 * whenever an admin creates, updates, publishes, or archives catalog data.
 */
export function revalidateStorefrontCatalog(productSlugs: string[] = []): void {
  try {
    for (const locale of ["en", "te"] as const) {
      revalidatePath(`/${locale}`, "layout");
      revalidatePath(`/${locale}`);
      revalidatePath(`/${locale}/shop`);
      revalidatePath(`/${locale}/search`);
      revalidatePath(`/${locale}/wishlist`);
      revalidatePath(`/${locale}/cart`);
      for (const slug of productSlugs) {
        if (slug) {
          revalidatePath(`/${locale}/product/${slug}`);
        }
      }
    }
    revalidatePath("/api/products");
  } catch {
    // No-op when executed outside a Next.js request context (e.g. CLI / node --test)
  }
}
