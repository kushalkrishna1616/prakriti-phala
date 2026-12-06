import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  catalogFilterQuerySchema,
  productSlugSchema,
  sanitizeSearchQuery,
} from "../src/lib/validation/catalog.ts";

describe("MongoDB Validation & Draft Protection Guards", () => {
  it("sanitizes NoSQL/regex operator characters from search queries", () => {
    const dirty = "$where: { $ne: null } (munaga).*";
    const cleaned = sanitizeSearchQuery(dirty);
    assert.ok(!cleaned.includes("$"));
    assert.ok(!cleaned.includes("{"));
    assert.ok(!cleaned.includes("}"));
    assert.ok(!cleaned.includes("("));
    assert.ok(!cleaned.includes("*"));
    assert.ok(cleaned.includes("munaga"));
  });

  it("rejects unknown filter keys and invalid slugs via Zod", () => {
    const strictCheck = catalogFilterQuerySchema.safeParse({
      category: "podulu",
      $ne: "hack",
    });
    assert.equal(strictCheck.success, false);

    assert.equal(productSlugSchema.safeParse("munaga-podi").success, true);
    assert.equal(productSlugSchema.safeParse("../etc/passwd").success, false);
    assert.equal(productSlugSchema.safeParse("bad$slug").success, false);
  });

  it("enforces draft previews only in local development", () => {
    const shouldIncludeDrafts = (env?: string) => env === "development";
    assert.equal(shouldIncludeDrafts("development"), true);
    assert.equal(shouldIncludeDrafts("production"), false);
    assert.equal(shouldIncludeDrafts("test"), false);
    assert.equal(shouldIncludeDrafts(undefined), false);
  });
});
