import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { getCatalogRepository } from "../src/lib/catalog/repository.ts";
import { POUR_MANIFEST, resolvePourAssets } from "../src/lib/pour/manifest.ts";

describe("PourScroll Manifest & Asset Budgets", () => {
  it("contains all required layers on disk within desktop/tablet/mobile budgets", () => {
    const publicDir = path.resolve(process.cwd(), "public");
    const assets = POUR_MANIFEST.defaultAssets;

    const requiredKeys = [
      "bg",
      "shadow",
      "bowlBack",
      "heap",
      "stream",
      "jar",
      "lid",
      "bowlFront",
      "particles",
      "staticStill",
    ] as const;

    let desktopTotalBytes = 0;
    let mobileTotalBytes = 0;

    for (const key of requiredKeys) {
      const relUrl = assets[key];
      assert.ok(relUrl.startsWith("/pour/"), `${key} must live inside /pour/`);
      const fullPath = path.join(publicDir, relUrl.replace(/^\//, ""));
      assert.ok(fs.existsSync(fullPath), `Missing pour asset: ${fullPath}`);
      const size = fs.statSync(fullPath).size;
      assert.ok(size > 0, `Empty pour asset: ${fullPath}`);
      desktopTotalBytes += size;
      if (key !== "particles" && key !== "staticStill") {
        mobileTotalBytes += size;
      }
    }

    const desktopKB = desktopTotalBytes / 1024;
    const mobileKB = mobileTotalBytes / 1024;

    assert.ok(
      desktopKB <= POUR_MANIFEST.budgetsKB.desktop,
      `Desktop assets ${desktopKB.toFixed(1)}KB exceed ${POUR_MANIFEST.budgetsKB.desktop}KB`
    );
    assert.ok(
      desktopKB <= POUR_MANIFEST.budgetsKB.tablet,
      `Tablet assets ${desktopKB.toFixed(1)}KB exceed ${POUR_MANIFEST.budgetsKB.tablet}KB`
    );
    assert.ok(
      mobileKB <= POUR_MANIFEST.budgetsKB.mobile,
      `Mobile assets ${mobileKB.toFixed(1)}KB exceed ${POUR_MANIFEST.budgetsKB.mobile}KB`
    );
  });

  it("allows admin asset overrides without altering default manifest", () => {
    const custom = resolvePourAssets({
      jar: "/pour/custom-jar.webp",
      heap: "/pour/custom-heap.webp",
    });
    assert.equal(custom.jar, "/pour/custom-jar.webp");
    assert.equal(custom.heap, "/pour/custom-heap.webp");
    assert.equal(custom.bg, POUR_MANIFEST.defaultAssets.bg);
    assert.equal(POUR_MANIFEST.defaultAssets.jar, "/pour/jar.svg");
  });

  it("resolves featuredPour product from catalog repository", async () => {
    const featured = await getCatalogRepository().getFeaturedPourProduct();
    assert.ok(featured !== null);
    assert.equal(featured.slug, "munaga-podi");
    assert.equal(featured.featuredPour, true);
  });
});
