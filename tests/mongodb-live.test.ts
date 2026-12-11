import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/mongoose.ts";
import {
  CategoryModel,
  ProductModel,
  SettingModel,
  VariantModel,
} from "../src/models/index.ts";

const envPath = path.resolve(process.cwd(), ".env.local");
if (!process.env.MONGODB_URI && fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envPath);
}

const hasRealMongoUri = Boolean(
  process.env.MONGODB_URI &&
    !process.env.MONGODB_URI.includes("<db_username>") &&
    !process.env.MONGODB_URI.includes("<db_password>")
);

describe("Live MongoDB Atlas Integration", { skip: !hasRealMongoUri }, () => {
  after(async () => {
    await mongoose.disconnect();
  });

  it("connects to Atlas and verifies all 10 collections exist", async () => {
    const conn = await connectToDatabase();
    const db = conn.connection.db;
    assert.ok(db, "Database handle must be active");

    const collections = await db.listCollections().toArray();
    const names = new Set(collections.map((c) => c.name));

    for (const expected of [
      "categories",
      "products",
      "variants",
      "users",
      "carts",
      "wishlists",
      "orders",
      "reviews",
      "settings",
      "auditLogs",
    ]) {
      assert.ok(names.has(expected), `Missing collection: ${expected}`);
    }
  });

  it("verifies seeded categories, preserved baseline drafts, 51 demo variants, and production draft protection", async () => {
    await connectToDatabase();

    const [
      categoryCount,
      productCount,
      poduluCount,
      palukuluCount,
      nonPublishedBaselineCount,
      demoVariantCount,
      settingsCount,
    ] = await Promise.all([
      CategoryModel.countDocuments({ visible: true }),
      ProductModel.countDocuments(),
      ProductModel.countDocuments({ categorySlug: "podulu" }),
      ProductModel.countDocuments({ categorySlug: "palukulu" }),
      ProductModel.countDocuments({
        status: mongoose.trusted({ $in: ["draft", "archived"] }),
      }),
      VariantModel.countDocuments({ isDemoVariant: true }),
      SettingModel.countDocuments({ key: "global" }),
    ]);

    assert.ok(categoryCount >= 2);
    assert.ok(productCount >= 17);
    assert.ok(poduluCount >= 11);
    assert.ok(palukuluCount >= 6);
    assert.ok(nonPublishedBaselineCount >= 1);
    assert.equal(demoVariantCount, 51);
    assert.equal(settingsCount, 1);

    const munaga = await ProductModel.findOne({ slug: "munaga-podi" }).lean();
    assert.ok(munaga);
    assert.ok(["draft", "archived"].includes(munaga.status));

    const munagaVariants = await VariantModel.find({ productId: munaga._id }).lean();
    assert.equal(munagaVariants.length, 3);
  });
});
