import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import mongoose from "mongoose";
import {
  evaluateAdminAccess,
  isAllowlistedAdminEmail,
  parseAllowlistedAdminEmails,
} from "../src/lib/auth/admin-allowlist.ts";
import { connectToDatabase } from "../src/lib/db/mongoose.ts";
import {
  adminCategoryPayloadSchema,
  adminInventoryUpdateSchema,
  adminProductPayloadSchema,
} from "../src/lib/validation/admin.ts";
import { categorySlugSchema } from "../src/lib/validation/catalog.ts";
import {
  AuditLogModel,
  CategoryModel,
  ProductModel,
  VariantModel,
} from "../src/models/index.ts";

const envPath = path.resolve(process.cwd(), ".env.local");
if (
  !process.env.MONGODB_URI &&
  fs.existsSync(envPath) &&
  typeof process.loadEnvFile === "function"
) {
  process.loadEnvFile(envPath);
}

const hasRealMongoUri = Boolean(
  process.env.MONGODB_URI &&
    !process.env.MONGODB_URI.includes("<db_username>") &&
    !process.env.MONGODB_URI.includes("<db_password>")
);

describe("Phase 6 Admin Security & Allowlist Enforcement", () => {
  const sampleEnv = "owner1@prakritiphala.test, PARTNER2@PrakritiPhala.test, intruder3@example.com";

  it("caps ADMIN_EMAILS allowlist to at most 2 normalized emails", () => {
    const list = parseAllowlistedAdminEmails(sampleEnv);
    assert.deepEqual(list, [
      "owner1@prakritiphala.test",
      "partner2@prakritiphala.test",
    ]);
    assert.equal(isAllowlistedAdminEmail("owner1@prakritiphala.test", sampleEnv), true);
    assert.equal(isAllowlistedAdminEmail("partner2@prakritiphala.test", sampleEnv), true);
    assert.equal(isAllowlistedAdminEmail("intruder3@example.com", sampleEnv), false);
    assert.equal(isAllowlistedAdminEmail("owner1@prakritiphala.test", ""), false);
  });

  it("denies unverified, customer, non-allowlisted, and unauthenticated sessions", () => {
    assert.equal(evaluateAdminAccess(null, sampleEnv).authorized, false);

    assert.equal(
      evaluateAdminAccess(
        {
          email: "owner1@prakritiphala.test",
          emailVerified: null,
          role: "admin",
        },
        sampleEnv
      ).reason,
      "email_unverified"
    );

    assert.equal(
      evaluateAdminAccess(
        {
          email: "owner1@prakritiphala.test",
          emailVerified: new Date(),
          role: "customer",
        },
        sampleEnv
      ).reason,
      "role_insufficient"
    );

    assert.equal(
      evaluateAdminAccess(
        {
          email: "intruder3@example.com",
          emailVerified: new Date(),
          role: "admin",
        },
        sampleEnv
      ).reason,
      "email_not_allowlisted"
    );

    assert.equal(
      evaluateAdminAccess(
        {
          email: "partner2@prakritiphala.test",
          emailVerified: new Date(),
          role: "admin",
        },
        sampleEnv
      ).authorized,
      true
    );
  });
});

describe("Phase 6 Admin Validation, Dynamic Categories & Multi-Variants", () => {
  it("supports dynamic category slugs beyond podulu/palukulu", () => {
    assert.equal(categorySlugSchema.safeParse("vadiyalu-crisps").success, true);
    assert.equal(
      adminCategoryPayloadSchema.safeParse({
        nameEn: "Homemade Vadiyalu",
        nameTe: "వడియాలు",
        introEn: "Sun-dried traditional crisps",
        sortOrder: 3,
        visible: true,
      }).success,
      true
    );
  });

  it("rejects negative stock, negative prices, and unverified published products", () => {
    assert.equal(
      adminInventoryUpdateSchema.safeParse({
        variantId: "507f1f77bcf86cd799439011",
        stock: -5,
      }).success,
      false
    );

    const publishWithoutCompliance = adminProductPayloadSchema.safeParse({
      nameEn: "Test Podi",
      nameTe: "టెస్ట్ పొడి",
      categorySlug: "podulu",
      status: "published",
      variants: [
        {
          label: "100g",
          grams: 100,
          sku: "TST-100",
          pricePaise: 12000,
          stock: 15,
        },
      ],
    });
    assert.equal(publishWithoutCompliance.success, false);

    const validDraftWithMultipleVariants = adminProductPayloadSchema.safeParse({
      nameEn: "Seasonal Spice Mix",
      nameTe: "మసాలా పొడి",
      categorySlug: "podulu",
      status: "draft",
      variants: [
        { label: "100g", grams: 100, sku: "SSM-100", pricePaise: 8000, stock: 50, isDefault: true },
        { label: "250g", grams: 250, sku: "SSM-250", pricePaise: 18000, stock: 30 },
        { label: "750g Custom", grams: 750, sku: "SSM-750", pricePaise: 49000, stock: 10 },
      ],
    });
    assert.equal(validDraftWithMultipleVariants.success, true);
  });
});

describe(
  "Phase 6 Live MongoDB Dynamic Category, Variant & Audit Persistence",
  { skip: !hasRealMongoUri },
  () => {
    const tempSlug = `test-cat-${Date.now()}`;
    const tempProdSlug = `test-prod-${Date.now()}`;
    let catId: mongoose.Types.ObjectId | null = null;
    let prodId: mongoose.Types.ObjectId | null = null;

    after(async () => {
      if (prodId) {
        await VariantModel.deleteMany({ productId: prodId });
        await ProductModel.deleteOne({ _id: prodId });
        await AuditLogModel.deleteMany({ entityId: String(prodId) });
      }
      if (catId) {
        await CategoryModel.deleteOne({ _id: catId });
      }
      await mongoose.disconnect();
    });

    it("creates dynamic category, multi-variant product, stock audit log, and archives cleanly", async () => {
      await connectToDatabase();

      const cat = await CategoryModel.create({
        slug: tempSlug,
        name: { en: "Test Specials", te: "ప్రత్యేక వంటకాలు" },
        intro: { en: "Temporary integration category" },
        sortOrder: 99,
        visible: false, // Prevents race with concurrent mongodb-live seeded count assertions
      });
      catId = cat._id;

      const prod = await ProductModel.create({
        slug: tempProdSlug,
        name: { en: "Test Turmeric Mix", te: "పసుపు మిశ్రమం" },
        categoryId: cat._id,
        categorySlug: cat.slug,
        status: "draft",
      });
      prodId = prod._id;

      const variant = await VariantModel.create({
        productId: prod._id,
        label: "250g",
        grams: 250,
        sku: `TEST-${Date.now()}`,
        pricePaise: 18000,
        stock: 25,
        isDefault: true,
        active: true,
        isDemoVariant: false,
      });

      assert.equal(variant.pricePaise, 18000);
      assert.equal(variant.stock, 25);

      await ProductModel.updateOne(
        { _id: prod._id },
        { $set: { status: "archived" } }
      );
      await AuditLogModel.create({
        action: "product.archive",
        entity: "product",
        entityId: String(prod._id),
        before: { status: "draft" },
        after: { status: "archived" },
      });

      const archived = await ProductModel.findById(prod._id).lean();
      assert.equal(archived?.status, "archived");
    });
  }
);
