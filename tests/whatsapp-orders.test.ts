import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/mongoose.ts";
import {
  adminUpdateWhatsAppOrder,
  createOrReuseWhatsAppOrder,
  expireStaleWhatsAppOrders,
} from "../src/lib/orders/whatsapp-order-service.ts";
import {
  whatsappOrderCreateSchema,
  whatsappSettingsSchema,
} from "../src/lib/validation/orders.ts";
import {
  buildWhatsAppClickToChatUrl,
  buildWhatsAppEnquiryMessage,
  buildWhatsAppOrderMessage,
  normalizeWhatsAppNumber,
} from "../src/lib/whatsapp/order-message.ts";
import {
  AuditLogModel,
  CategoryModel,
  OrderModel,
  ProductModel,
  SettingModel,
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

describe("Phase 8 WhatsApp Message & Settings Validation", () => {
  it("normalizes Indian & international business WhatsApp numbers without hardcoded fallbacks", () => {
    assert.equal(normalizeWhatsAppNumber("+91 98765 43210"), "919876543210");
    assert.equal(normalizeWhatsAppNumber("9876543210"), "919876543210");
    assert.equal(normalizeWhatsAppNumber("09876543210"), "919876543210");
    assert.equal(normalizeWhatsAppNumber("919876543210"), "919876543210");
    assert.equal(normalizeWhatsAppNumber("12345"), null);
    assert.equal(normalizeWhatsAppNumber(""), null);
    assert.equal(normalizeWhatsAppNumber(null), null);
  });

  it("formats bilingual EN & TE WhatsApp messages and valid URL-encoded click-to-chat links", () => {
    const enMsg = buildWhatsAppOrderMessage({
      orderNumber: "PP-0001",
      locale: "en",
      lines: [
        { nameEn: "Munaga Podi", nameTe: "మునగ పొడి", variantLabel: "100g", quantity: 2, subtotalPaise: 16000 },
        { nameEn: "Karivepaku Podi", nameTe: "కరివేపాకు పొడి", variantLabel: "250g", quantity: 1, subtotalPaise: 18000 },
      ],
      subtotalPaise: 34000,
    });
    assert.ok(enMsg.includes("Order ID: PP-0001"));
    assert.ok(enMsg.includes("1. Munaga Podi"));
    assert.ok(enMsg.includes("*Total Items:* 3"));
    assert.ok(enMsg.includes("*Subtotal:* ₹340"));
    assert.ok(enMsg.includes("To be confirmed"));

    const teMsg = buildWhatsAppOrderMessage({
      orderNumber: "PP-0002",
      locale: "te",
      lines: [
        { nameEn: "Munaga Podi", nameTe: "మునగ పొడి", variantLabel: "100g", quantity: 1, subtotalPaise: 8000 },
      ],
      subtotalPaise: 8000,
    });
    assert.ok(teMsg.includes("ఆర్డర్ ID: PP-0002"));
    assert.ok(teMsg.includes("1. మునగ పొడి"));
    assert.ok(teMsg.includes("*ఉపమొత్తం:* ₹80"));

    const url = buildWhatsAppClickToChatUrl("+91 98765 43210", enMsg);
    assert.ok(url.startsWith("https://wa.me/919876543210?text="));
    assert.ok(!url.includes("@"));

    const enquiry = buildWhatsAppEnquiryMessage("en");
    assert.ok(enquiry.includes("enquiry"));
  });

  it("validates Zod WhatsApp order payloads & rejects enabling without business number", () => {
    assert.equal(
      whatsappSettingsSchema.safeParse({
        enabled: true,
        businessNumber: "",
        orderExpiryHours: 48,
        greetingEn: "Hello",
        greetingTe: "నమస్కారం",
        closingEn: "Thanks",
        closingTe: "ధన్యవాదాలు",
      }).success,
      false
    );

    assert.equal(
      whatsappOrderCreateSchema.safeParse({
        lines: [],
        locale: "en",
      }).success,
      false
    );
  });
});

describe(
  "Phase 8 Live MongoDB Order Lifecycle, Deduplication & Atomic Stock",
  { skip: !hasRealMongoUri },
  () => {
    const ts = Date.now();
    let origGlobalSetting: Record<string, unknown> | null = null;
    let tempCatId: mongoose.Types.ObjectId | null = null;
    let tempProdId: mongoose.Types.ObjectId | null = null;
    let tempVar1Id: mongoose.Types.ObjectId | null = null;
    let tempVar2Id: mongoose.Types.ObjectId | null = null;
    const createdOrderIds: mongoose.Types.ObjectId[] = [];
    const fakeCustomerId = new mongoose.Types.ObjectId();
    const fakeAdminId = new mongoose.Types.ObjectId();

    after(async () => {
      if (mongoose.connection.readyState === 1) {
        if (origGlobalSetting) {
          await SettingModel.replaceOne(
            { key: "global" },
            origGlobalSetting,
            { upsert: true }
          );
        }
        if (createdOrderIds.length > 0) {
          await OrderModel.deleteMany({
            _id: mongoose.trusted({ $in: createdOrderIds }),
          });
          await AuditLogModel.deleteMany({
            entityId: mongoose.trusted({
              $in: createdOrderIds.map((id) => String(id)),
            }),
          });
        }
        if (tempVar1Id || tempVar2Id) {
          const vids = [tempVar1Id, tempVar2Id].filter(
            (v): v is mongoose.Types.ObjectId => Boolean(v)
          );
          await VariantModel.deleteMany({
            _id: mongoose.trusted({ $in: vids }),
          });
          await AuditLogModel.deleteMany({
            entityId: mongoose.trusted({ $in: vids.map((id) => String(id)) }),
          });
        }
        if (tempProdId) {
          await ProductModel.deleteOne({ _id: tempProdId });
        }
        if (tempCatId) {
          await CategoryModel.deleteOne({ _id: tempCatId });
        }
      }
      await mongoose.disconnect();
    });

    it("handles missing WhatsApp number, server pricing, duplicate prevention, atomic stock deduction & restore, and expiry", async () => {
      await connectToDatabase();
      origGlobalSetting = (await SettingModel.findOne({ key: "global" }).lean()) as Record<
        string,
        unknown
      > | null;

      // Setup temp product + 2 variants (one in-stock, one out-of-stock)
      const cat = await CategoryModel.create({
        slug: `wa-test-cat-${ts}`,
        name: { en: "WA Test", te: "పరీక్ష" },
        intro: { en: "Temp" },
        sortOrder: 99,
        visible: false,
      });
      tempCatId = cat._id;

      const prod = await ProductModel.create({
        slug: `wa-test-prod-${ts}`,
        name: { en: "Test Spice Pack", te: "మసాలా" },
        categoryId: cat._id,
        categorySlug: cat.slug,
        status: "published",
        compliance: { reviewed: true, intendedUse: "Culinary test" },
      });
      tempProdId = prod._id;

      const [v1, v2] = await VariantModel.create([
        {
          productId: prod._id,
          label: "100g",
          grams: 100,
          sku: `WAT-100-${ts}`,
          pricePaise: 9000,
          stock: 5,
          isDefault: true,
          active: true,
          isDemoVariant: false,
        },
        {
          productId: prod._id,
          label: "250g",
          grams: 250,
          sku: `WAT-250-${ts}`,
          pricePaise: 20000,
          stock: 0,
          isDefault: false,
          active: true,
          isDemoVariant: false,
        },
      ]);
      tempVar1Id = v1._id;
      tempVar2Id = v2._id;

      // 1. Missing/disabled business number rejected honestly
      await SettingModel.findOneAndUpdate(
        { key: "global" },
        { $set: { "whatsappOrdering.enabled": false, "whatsappOrdering.businessNumber": null } },
        { upsert: true }
      );
      const disabledAttempt = await createOrReuseWhatsAppOrder({
        lines: [{ productId: String(prod._id), variantId: String(v1._id), quantity: 1 }],
        pincode: "560071",
        locale: "en",
      });
      assert.equal(disabledAttempt.ok, false);
      if (!disabledAttempt.ok) assert.equal(disabledAttempt.status, 503);

      // 2. Enable business number in MongoDB (entered as 10-digit -> normalized via schema)
      await SettingModel.findOneAndUpdate(
        { key: "global" },
        {
          $set: {
            "whatsappOrdering.enabled": true,
            "whatsappOrdering.businessNumber": "919876500000",
            "whatsappOrdering.orderExpiryHours": 24,
          },
        },
        { upsert: true }
      );

      // 2b. Unsupported & invalid PIN codes rejected server-side
      const tsReject = await createOrReuseWhatsAppOrder({
        lines: [{ productId: String(prod._id), variantId: String(v1._id), quantity: 1 }],
        pincode: "500001",
        locale: "en",
      });
      assert.equal(tsReject.ok, false);
      if (!tsReject.ok) assert.equal(tsReject.status, 400);

      // 2c. Demo variant / draft product strictly blocked even in development
      const draftDemoAttempt = await VariantModel.create({
        productId: prod._id,
        label: "Demo 50g",
        grams: 50,
        sku: `WAT-DEMO-${ts}`,
        pricePaise: 5000,
        stock: 10,
        isDefault: false,
        active: true,
        isDemoVariant: true,
      });
      const demoOrderReject = await createOrReuseWhatsAppOrder({
        lines: [{ productId: String(prod._id), variantId: String(draftDemoAttempt._id), quantity: 1 }],
        pincode: "560071",
        locale: "en",
      });
      assert.equal(demoOrderReject.ok, false);
      await VariantModel.deleteOne({ _id: draftDemoAttempt._id });

      // 3. Out-of-stock variant blocked cleanly
      const oosAttempt = await createOrReuseWhatsAppOrder({
        lines: [{ productId: String(prod._id), variantId: String(v2._id), quantity: 1 }],
        pincode: "560071",
        locale: "en",
      });
      assert.equal(oosAttempt.ok, false);
      if (!oosAttempt.ok) assert.equal(oosAttempt.status, 409);

      // 4. Create multi-quantity WhatsApp order & verify server-computed price + PIN location + NO premature stock deduction
      const idemKey = `test_idem_${ts}`;
      const orderAttempt = await createOrReuseWhatsAppOrder({
        lines: [{ productId: String(prod._id), variantId: String(v1._id), quantity: 2 }],
        pincode: "560071",
        locale: "en",
        userId: String(fakeCustomerId),
        idempotencyKey: idemKey,
      });
      assert.equal(orderAttempt.ok, true);
      if (!orderAttempt.ok) return;
      assert.equal(orderAttempt.reused, false);
      assert.equal(orderAttempt.order.subtotalPaise, 18000);
      assert.equal(orderAttempt.order.status, "pending_whatsapp");
      assert.equal(orderAttempt.order.deliveryLocation?.pincode, "560071");
      assert.equal(orderAttempt.order.deliveryLocation?.state, "Karnataka");
      assert.ok(orderAttempt.order.message.includes("560071"));
      createdOrderIds.push(new mongoose.Types.ObjectId(orderAttempt.order.id));

      const v1AfterOpen = await VariantModel.findById(v1._id).lean();
      assert.equal(v1AfterOpen?.stock, 5, "Opening WhatsApp must NOT deduct stock");

      // 5. Duplicate click prevention via idempotency & matching fingerprint
      const dupAttempt = await createOrReuseWhatsAppOrder({
        lines: [{ productId: String(prod._id), variantId: String(v1._id), quantity: 2 }],
        pincode: "560071",
        locale: "en",
        userId: String(fakeCustomerId),
      });
      assert.equal(dupAttempt.ok, true);
      if (dupAttempt.ok) {
        assert.equal(dupAttempt.reused, true);
        assert.equal(dupAttempt.order.orderNumber, orderAttempt.order.orderNumber);
      }

      // 6. Admin updates price on variant -> historical order snapshot stays ₹90/pack (18000 subtotal)!
      await VariantModel.updateOne({ _id: v1._id }, { $set: { pricePaise: 11000 } });

      // 7. Admin confirms order -> stock atomically deducted from 5 to 3, shipping charge added
      const confirmRes = await adminUpdateWhatsAppOrder({
        orderId: orderAttempt.order.id,
        adminId: String(fakeAdminId),
        patch: {
          status: "confirmed",
          shippingPaise: 5000,
          deliveryConfirmed: true,
        },
      });
      assert.equal(confirmRes.ok, true);

      const v1AfterConfirm = await VariantModel.findById(v1._id).lean();
      assert.equal(v1AfterConfirm?.stock, 3);

      const confirmedDoc = await OrderModel.findById(orderAttempt.order.id).lean();
      assert.equal(confirmedDoc?.amounts.subtotalPaise, 18000);
      assert.equal(confirmedDoc?.amounts.totalPaise, 23000);
      assert.equal(confirmedDoc?.stockDeducted, true);

      // 8. Admin cancels confirmed order -> stock atomically restored back to 5
      const cancelRes = await adminUpdateWhatsAppOrder({
        orderId: orderAttempt.order.id,
        adminId: String(fakeAdminId),
        patch: { status: "cancelled" },
      });
      assert.equal(cancelRes.ok, true);

      const v1AfterCancel = await VariantModel.findById(v1._id).lean();
      assert.equal(v1AfterCancel?.stock, 5);

      // 9. Expired order sweep marks overdue pending order as expired
      const overdueOrder = await createOrReuseWhatsAppOrder({
        lines: [{ productId: String(prod._id), variantId: String(v1._id), quantity: 1 }],
        pincode: "520001",
        locale: "te",
        guestClientKey: `guest_${ts}`,
      });
      assert.equal(overdueOrder.ok, true);
      if (overdueOrder.ok) {
        const overdueId = new mongoose.Types.ObjectId(overdueOrder.order.id);
        createdOrderIds.push(overdueId);
        await OrderModel.updateOne(
          { _id: overdueId },
          { $set: { expiresAt: new Date(Date.now() - 10_000) } }
        );
        await expireStaleWhatsAppOrders();
        const expiredDoc = await OrderModel.findById(overdueId).lean();
        assert.equal(expiredDoc?.status, "expired");

        const confirmExpired = await adminUpdateWhatsAppOrder({
          orderId: String(overdueId),
          adminId: String(fakeAdminId),
          patch: { status: "confirmed" },
        });
        assert.equal(confirmExpired.ok, false);
        if (!confirmExpired.ok) assert.equal(confirmExpired.status, 409);
      }
    });
  }
);
