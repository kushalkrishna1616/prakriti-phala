import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PREVIEW_CATEGORIES, PREVIEW_PRODUCTS } from "../src/data/preview-catalogue.ts";
import { mergeCartLines } from "../src/lib/catalog/cart-sync.ts";
import {
  computeDemoCartSubtotalPaise,
  getDefaultVariant,
  getStartingDemoPricePaise,
} from "../src/lib/catalog/pricing.ts";
import { getCatalogRepository } from "../src/lib/catalog/repository.ts";

describe("Prakriti Phala Preview Catalogue & Content Integrity", () => {
  it("contains all 17 products (11 Podulu + 6 Palukulu) as drafts", () => {
    assert.equal(PREVIEW_CATEGORIES.length, 2);
    assert.equal(PREVIEW_PRODUCTS.length, 17);

    const podulu = PREVIEW_PRODUCTS.filter((p) => p.categorySlug === "podulu");
    const palukulu = PREVIEW_PRODUCTS.filter((p) => p.categorySlug === "palukulu");
    assert.equal(podulu.length, 11);
    assert.equal(palukulu.length, 6);

    const slugs = new Set(PREVIEW_PRODUCTS.map((p) => p.slug));
    assert.equal(slugs.size, 17);
    assert.ok(slugs.has("vusiri-podi"));
    assert.ok(slugs.has("vusiri-palukulu"));

    for (const product of PREVIEW_PRODUCTS) {
      assert.equal(product.status, "draft");
      assert.equal(product.isPublishedForProduction, false);
      assert.equal(product.compliance.reviewed, false);
      assert.equal(product.compliance.intendedUse, null);
      assert.equal(product.content.ingredients, null);
      assert.equal(product.content.allergens, null);
      assert.equal(product.content.nutrition, null);
      assert.equal(product.content.shelfLife, null);
      assert.equal(product.variants.length, 3);
      assert.ok(product.variants.every((v) => v.isDemoVariant && v.stock === null));
    }

    const alanerudu = PREVIEW_PRODUCTS.find((p) => p.slug === "alanerudu-palukulu");
    const senku = PREVIEW_PRODUCTS.find((p) => p.slug === "senku-puvulu-palukulu");
    assert.equal(alanerudu?.name.te, null);
    assert.equal(senku?.name.te, null);
  });

  it("filters by category, search query (EN/TE), weight, and price range", async () => {
    const repo = getCatalogRepository();

    const podulu = await repo.getProducts({ category: "podulu" });
    assert.equal(podulu.length, 11);

    const teluguSearch = await repo.getProducts({ search: "మునగ" });
    assert.equal(teluguSearch.length, 1);
    assert.equal(teluguSearch[0]?.slug, "munaga-podi");

    const vusiriSearch = await repo.getProducts({ search: "vusiri" });
    assert.equal(vusiriSearch.length, 2);

    const priceFiltered = await repo.getProducts({
      minPricePaise: 18000,
      maxPricePaise: 21000,
    });
    assert.ok(priceFiltered.length > 0);
    for (const item of priceFiltered) {
      const start = getStartingDemoPricePaise(item);
      assert.ok(start !== null && start >= 18000 && start <= 21000);
    }
  });

  it("sorts products accurately by price and name", async () => {
    const repo = getCatalogRepository();

    const asc = await repo.getProducts({ sort: "price-asc" });
    for (let i = 1; i < asc.length; i++) {
      const prev = getStartingDemoPricePaise(asc[i - 1]!) ?? 0;
      const curr = getStartingDemoPricePaise(asc[i]!) ?? 0;
      assert.ok(prev <= curr);
    }

    const byName = await repo.getProducts({ sort: "name-asc" });
    assert.equal(byName[0]?.name.en, "Alanerudu");
  });

  it("computes demo cart subtotals from catalog variants and caps quantities", () => {
    const munaga = PREVIEW_PRODUCTS.find((p) => p.slug === "munaga-podi")!;
    const v100 = getDefaultVariant(munaga)!;
    const v250 = munaga.variants.find((v) => v.grams === 250)!;

    const merged = mergeCartLines(
      [{ productId: munaga.id, variantId: v100.id, quantity: 2 }],
      [
        { productId: munaga.id, variantId: v100.id, quantity: 12 },
        { productId: munaga.id, variantId: v250.id, quantity: 1 },
      ]
    );

    assert.equal(merged.length, 2);
    assert.equal(merged[0]?.quantity, 10);
    assert.equal(merged[1]?.quantity, 1);

    const expected = (v100.pricePaise ?? 0) * 10 + (v250.pricePaise ?? 0);
    assert.equal(computeDemoCartSubtotalPaise(merged, PREVIEW_PRODUCTS), expected);
  });
});
