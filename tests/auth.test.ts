import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import mongoose from "mongoose";
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  verifyPassword,
} from "../src/lib/auth/password.ts";
import { checkRateLimit } from "../src/lib/security/ratelimit.ts";
import {
  addressSchema,
  cartAddSchema,
  registerSchema,
  resetPasswordSchema,
} from "../src/lib/validation/auth.ts";
import { connectToDatabase } from "../src/lib/db/mongoose.ts";
import {
  AuthTokenModel,
  CartModel,
  ProductModel,
  UserModel,
  VariantModel,
  WishlistModel,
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

describe("Phase 5 Auth Security Primitives", () => {
  it("hashes passwords with Argon2id and rejects incorrect passwords", async () => {
    const hash = await hashPassword("Prakriti123");
    assert.ok(hash.startsWith("$argon2id$"), "Expected Argon2id PHC string");
    assert.equal(await verifyPassword(hash, "Prakriti123"), true);
    assert.equal(await verifyPassword(hash, "WrongPassword1"), false);
    assert.equal(await verifyPassword("not-a-valid-hash", "Prakriti123"), false);
  });

  it("generates single-use opaque tokens with deterministic SHA-256 hashes", () => {
    const first = generateOpaqueToken();
    const second = generateOpaqueToken();
    assert.notEqual(first.rawToken, second.rawToken);
    assert.equal(first.rawToken.length, 64);
    assert.equal(hashOpaqueToken(first.rawToken), first.tokenHash);
    assert.notEqual(first.rawToken, first.tokenHash);
  });

  it("enforces Zod validation and rejects role privilege injection on registration", () => {
    const weak = registerSchema.safeParse({
      name: "Test User",
      email: "user@example.com",
      password: "weak",
    });
    assert.equal(weak.success, false);

    const injectedRole = registerSchema.safeParse({
      name: "Test User",
      email: "user@example.com",
      password: "Password123",
      role: "admin",
    });
    assert.equal(
      injectedRole.success,
      false,
      "Strict register schema must reject unauthorized role fields"
    );

    const valid = registerSchema.safeParse({
      name: "  Lakshmi Devi ",
      email: "LAKSHMI@Example.com",
      password: "Password123",
      phone: "9876543210",
    });
    assert.equal(valid.success, true);
    if (valid.success) {
      assert.equal(valid.data.email, "lakshmi@example.com");
      assert.equal(valid.data.name, "Lakshmi Devi");
    }

    assert.equal(
      addressSchema.safeParse({
        name: "Test",
        phone: "9876543210",
        line1: "Plot 12",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "50001",
      }).success,
      false,
      "Must reject non-6-digit pincodes"
    );

    assert.equal(
      cartAddSchema.safeParse({
        productId: "507f1f77bcf86cd799439011",
        variantId: "507f1f77bcf86cd799439012",
        quantity: 25,
      }).success,
      false,
      "Must reject quantity above cap (10)"
    );

    assert.equal(
      resetPasswordSchema.safeParse({
        token: "not-hex!",
        password: "Password123",
      }).success,
      false
    );
  });

  it("enforces rate limits per key", async () => {
    const key = `test-rl-${Date.now()}`;
    const r1 = await checkRateLimit(key, 2, 60);
    const r2 = await checkRateLimit(key, 2, 60);
    const r3 = await checkRateLimit(key, 2, 60);
    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
    assert.equal(r3.allowed, false);
    assert.ok(r3.retryAfterSeconds > 0);
  });
});

describe(
  "Phase 5 Live MongoDB Auth, Wishlist & Cart Persistence",
  { skip: !hasRealMongoUri },
  () => {
    const createdUserIds: mongoose.Types.ObjectId[] = [];
    const testEmail = `phase5-test-${Date.now()}@example.com`;

    after(async () => {
      if (createdUserIds.length > 0) {
        await Promise.all([
          AuthTokenModel.deleteMany({
            userId: mongoose.trusted({ $in: createdUserIds }),
          }),
          CartModel.deleteMany({
            userId: mongoose.trusted({ $in: createdUserIds }),
          }),
          WishlistModel.deleteMany({
            userId: mongoose.trusted({ $in: createdUserIds }),
          }),
          UserModel.deleteMany({
            _id: mongoose.trusted({ $in: createdUserIds }),
          }),
        ]);
      }
      await mongoose.disconnect();
    });

    it("enforces customer role, prevents duplicate accounts, and verifies single-use tokens", async () => {
      await connectToDatabase();
      const passwordHash = await hashPassword("Prakriti123!");

      const user = await UserModel.create({
        email: testEmail,
        passwordHash,
        name: "Phase 5 Test Customer",
        role: "customer",
        authProviders: ["credentials"],
        emailVerified: null,
      });
      createdUserIds.push(user._id);
      assert.equal(user.role, "customer");

      // passwordHash must be excluded by default select
      const defaultSelected = await UserModel.findById(user._id).lean();
      assert.equal(
        (defaultSelected as unknown as Record<string, unknown>)?.passwordHash,
        undefined
      );

      // Duplicate email must fail unique index
      await assert.rejects(
        async () => {
          await UserModel.create({
            email: testEmail,
            passwordHash,
            name: "Duplicate",
            role: "customer",
          });
        },
        (err: unknown) =>
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          (err as { code?: number }).code === 11000
      );

      // Single-use opaque token consumption
      const { rawToken, tokenHash } = generateOpaqueToken();
      await AuthTokenModel.create({
        userId: user._id,
        type: "email_verification",
        tokenHash,
        expiresAt: new Date(Date.now() + 60_000),
      });

      const firstConsume = await AuthTokenModel.findOneAndUpdate(
        {
          tokenHash: hashOpaqueToken(rawToken),
          type: "email_verification",
          usedAt: null,
          expiresAt: mongoose.trusted({ $gt: new Date() }),
        },
        { $set: { usedAt: new Date() } },
        { returnDocument: "after" }
      );
      assert.ok(firstConsume, "First token consumption must succeed");

      const replayConsume = await AuthTokenModel.findOneAndUpdate(
        {
          tokenHash: hashOpaqueToken(rawToken),
          type: "email_verification",
          usedAt: null,
          expiresAt: mongoose.trusted({ $gt: new Date() }),
        },
        { $set: { usedAt: new Date() } },
        { returnDocument: "after" }
      );
      assert.equal(replayConsume, null, "Single-use token replay must fail");
    });

    it("persists cart & wishlist documents scoped by userId with no duplicates", async () => {
      await connectToDatabase();
      const userId = createdUserIds[0];
      assert.ok(userId);

      const sampleProduct = await ProductModel.findOne({ slug: "munaga-podi" })
        .select("_id")
        .lean();
      assert.ok(sampleProduct);

      const sampleVariant = await VariantModel.findOne({
        productId: sampleProduct._id,
        active: true,
      })
        .select("_id pricePaise")
        .lean();
      assert.ok(sampleVariant);

      await WishlistModel.findOneAndUpdate(
        { userId },
        { $addToSet: { productIds: sampleProduct._id } },
        { upsert: true }
      );
      await WishlistModel.findOneAndUpdate(
        { userId },
        { $addToSet: { productIds: sampleProduct._id } },
        { upsert: true }
      );
      const wishlistDoc = await WishlistModel.findOne({ userId }).lean();
      assert.equal(wishlistDoc?.productIds.length, 1);

      await CartModel.findOneAndUpdate(
        { userId },
        {
          $set: {
            lines: [
              {
                productId: sampleProduct._id,
                variantId: sampleVariant._id,
                quantity: 2,
              },
            ],
          },
        },
        { upsert: true }
      );

      const savedCart = await CartModel.findOne({ userId }).lean();
      assert.equal(savedCart?.lines.length, 1);
      assert.equal(savedCart?.lines[0]?.quantity, 2);
    });
  }
);
