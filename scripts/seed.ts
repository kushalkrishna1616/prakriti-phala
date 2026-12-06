import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import {
  PREVIEW_CATEGORIES,
  PREVIEW_PRODUCTS,
} from "../src/data/preview-catalogue.ts";
import { connectToDatabase } from "../src/lib/db/mongoose.ts";
import {
  AuditLogModel,
  CartModel,
  CategoryModel,
  OrderModel,
  ProductModel,
  ReviewModel,
  SettingModel,
  UserModel,
  VariantModel,
  WishlistModel,
} from "../src/models/index.ts";

function loadLocalEnvIfPresent() {
  if (process.env.MONGODB_URI) return;
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

export interface SeedSummary {
  categoriesCount: number;
  productsCount: number;
  demoVariantsCount: number;
  settingsCount: number;
}

/**
 * Idempotent seed for Prakriti Phala:
 * - Upserts both categories (podulu, palukulu)
 * - Upserts all 17 specification products as status: "draft" (no invented content)
 * - Upserts clearly flagged development-only demo variants (isDemoVariant: true)
 * - Upserts global settings template without overwriting admin changes
 */
export async function runSeed(): Promise<SeedSummary> {
  loadLocalEnvIfPresent();
  await connectToDatabase();

  const categoryIdBySlug = new Map<string, unknown>();

  for (const cat of PREVIEW_CATEGORIES) {
    const doc = await CategoryModel.findOneAndUpdate(
      { slug: cat.slug },
      {
        $setOnInsert: {
          slug: cat.slug,
          name: cat.name,
          intro: cat.intro,
          image: null,
          imagePlaceholderLabel: cat.imagePlaceholderLabel,
          sortOrder: cat.sortOrder,
          visible: cat.visible,
          filterConfig: {},
        },
      },
      { upsert: true, returnDocument: "after" }
    );
    categoryIdBySlug.set(cat.slug, doc._id);
  }

  const expectedDemoSkus: string[] = [];
  for (const prod of PREVIEW_PRODUCTS) {
    const categoryId = categoryIdBySlug.get(prod.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug ${prod.categorySlug}`);
    }

    const productDoc = await ProductModel.findOneAndUpdate(
      { slug: prod.slug },
      {
        $setOnInsert: {
          slug: prod.slug,
          name: prod.name,
          categoryId,
          categorySlug: prod.categorySlug,
          status: "draft",
          tags: prod.tags,
          aliases: prod.aliases,
          media: prod.media,
          content: {
            description: null,
            ingredients: null,
            suggestedUse: null,
            storage: null,
            shelfLife: null,
            nutrition: null,
            allergens: null,
            packagingNotes: null,
          },
          compliance: {
            intendedUse: null,
            reviewed: false,
            licenceRef: null,
          },
          featured: prod.featured,
          featuredPour: prod.featuredPour,
          sortOrder: prod.sortOrder,
          seo: { title: null, description: null },
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    for (const variant of prod.variants) {
      expectedDemoSkus.push(variant.sku);
      await VariantModel.findOneAndUpdate(
        { sku: variant.sku },
        {
          $setOnInsert: {
            productId: productDoc._id,
            label: variant.label,
            grams: variant.grams,
            sku: variant.sku,
            pricePaise: variant.pricePaise,
            comparePaise: variant.comparePaise,
            stock: null,
            reserved: 0,
            lowStockAt: variant.lowStockAt,
            isDefault: variant.isDefault,
            active: variant.active,
            isDemoVariant: true,
          },
        },
        { upsert: true, returnDocument: "after" }
      );
    }
  }

  // Clean up any legacy colliding demo SKUs from earlier seed runs
  await VariantModel.deleteMany({
    isDemoVariant: true,
    sku: mongoose.trusted({ $nin: expectedDemoSkus }),
  });

  // Ensure all 10 schema collections & indexes are initialized in Atlas
  await Promise.all([
    CategoryModel.createCollection(),
    ProductModel.createCollection(),
    VariantModel.createCollection(),
    UserModel.createCollection(),
    CartModel.createCollection(),
    WishlistModel.createCollection(),
    OrderModel.createCollection(),
    ReviewModel.createCollection(),
    SettingModel.createCollection(),
    AuditLogModel.createCollection(),
  ]);

  await SettingModel.findOneAndUpdate(
    { key: "global" },
    {
      $setOnInsert: {
        key: "global",
        shippingRules: {
          freeShippingThresholdPaise: null,
          flatRatePaise: null,
        },
        taxSettings: {
          gstInclusive: null,
          gstRatePercent: null,
        },
        storeDetails: {
          fssaiNumber: null,
          gstin: null,
          registeredAddress: null,
          supportEmail: null,
          whatsappUrl: null,
        },
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  const [categoriesCount, productsCount, demoVariantsCount, settingsCount] =
    await Promise.all([
      CategoryModel.countDocuments(),
      ProductModel.countDocuments(),
      VariantModel.countDocuments({ isDemoVariant: true }),
      SettingModel.countDocuments(),
    ]);

  return {
    categoriesCount,
    productsCount,
    demoVariantsCount,
    settingsCount,
  };
}

const isCliRun =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCliRun) {
  runSeed()
    .then(async (summary) => {
      console.log("Seed completed successfully:", summary);
      const mongoose = (await import("mongoose")).default;
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err: unknown) => {
      console.error(
        "Seed failed:",
        err instanceof Error ? err.message : "Unknown error"
      );
      process.exit(1);
    });
}
