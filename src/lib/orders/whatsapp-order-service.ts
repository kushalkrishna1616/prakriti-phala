import crypto from "node:crypto";
import mongoose from "mongoose";
import type { NextRequest } from "next/server";
import { connectToDatabase } from "../db/mongoose.ts";
import { getClientIp } from "../security/ratelimit.ts";
import {
  buildWhatsAppClickToChatUrl,
  buildWhatsAppOrderMessage,
  normalizeWhatsAppNumber,
} from "../whatsapp/order-message.ts";
import {
  lookupDeliveryPincode,
  PincodeLookupUnavailableError,
} from "../shipping/pincode-service.ts";
import {
  AuditLogModel,
  OrderModel,
  ProductModel,
  SettingModel,
  VariantModel,
  type OrderDoc,
} from "../../models/index.ts";
import type { OrderStatus } from "../../models/Order.ts";

async function writeOrderAudit(params: {
  actorId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  request?: NextRequest;
}) {
  try {
    await AuditLogModel.create({
      actorId: params.actorId,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId ?? null,
      before: params.before ?? null,
      after: params.after ?? null,
      ip: params.request ? getClientIp(params.request) : null,
      at: new Date(),
    });
  } catch (err: unknown) {
    console.error("Order audit write failed:", err instanceof Error ? err.message : err);
  }
}

export interface WhatsAppPublicSettings {
  enabled: boolean;
  businessNumber: string | null;
  orderExpiryHours: number;
  greetingEn: string;
  greetingTe: string;
  closingEn: string;
  closingTe: string;
}

const DEFAULT_WHATSAPP_SETTINGS: WhatsAppPublicSettings = {
  enabled: false,
  businessNumber: null,
  orderExpiryHours: 48,
  greetingEn: "Hello! I would like to place an order.",
  greetingTe: "నమస్కారం! నేను ఈ క్రింది ఆర్డర్ ఇవ్వాలనుకుంటున్నాను.",
  closingEn:
    "Please confirm availability, delivery charges and payment options.\n\nThank you!",
  closingTe:
    "దయచేసి లభ్యత, డెలివరీ ఛార్జీలు మరియు చెల్లింపు వివరాలను నిర్ధారించండి.\n\nధన్యవాదాలు!",
};

export async function getWhatsAppPublicSettings(): Promise<WhatsAppPublicSettings> {
  await connectToDatabase();
  const doc = await SettingModel.findOne({ key: "global" })
    .select("whatsappOrdering")
    .lean();

  const w = doc?.whatsappOrdering;
  const businessNumber = normalizeWhatsAppNumber(w?.businessNumber ?? null);

  return {
    enabled: Boolean(w?.enabled && businessNumber),
    businessNumber,
    orderExpiryHours:
      typeof w?.orderExpiryHours === "number" ? w.orderExpiryHours : 48,
    greetingEn: w?.greetingEn?.trim() || DEFAULT_WHATSAPP_SETTINGS.greetingEn,
    greetingTe: w?.greetingTe?.trim() || DEFAULT_WHATSAPP_SETTINGS.greetingTe,
    closingEn: w?.closingEn?.trim() || DEFAULT_WHATSAPP_SETTINGS.closingEn,
    closingTe: w?.closingTe?.trim() || DEFAULT_WHATSAPP_SETTINGS.closingTe,
  };
}

export async function expireStaleWhatsAppOrders(): Promise<number> {
  await connectToDatabase();
  const now = new Date();
  const res = await OrderModel.updateMany(
    {
      status: "pending_whatsapp",
      expiresAt: mongoose.trusted({ $ne: null, $lt: now }),
    },
    { $set: { status: "expired" } }
  );
  return res.modifiedCount ?? 0;
}

async function generateNextOrderNumber(): Promise<string> {
  const counter = await SettingModel.findOneAndUpdate(
    { key: "order_seq" },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  ).lean();
  const num = typeof counter?.seq === "number" ? counter.seq : 1;
  return `PP-${String(num).padStart(4, "0")}`;
}

export function computeCartFingerprint(
  lines: Array<{ productId: string; variantId: string; quantity: number }>,
  locale: "en" | "te",
  pincode = ""
): string {
  const normalized = lines
    .map((l) => `${l.productId}:${l.variantId}:${l.quantity}`)
    .sort()
    .join("|");
  return crypto
    .createHash("sha256")
    .update(`${locale}::${pincode}::${normalized}`)
    .digest("hex");
}

function formatOrderResponsePayload(
  order: OrderDoc & { _id: unknown; createdAt?: Date },
  settings: WhatsAppPublicSettings
) {
  const locale = (order.locale === "te" ? "te" : "en") as "en" | "te";
  const deliveryLocation =
    order.addressSnapshot?.pincode && order.addressSnapshot?.state
      ? {
          pincode: order.addressSnapshot.pincode,
          district: order.addressSnapshot.district || order.addressSnapshot.city || "",
          state: order.addressSnapshot.state,
        }
      : null;

  const message = buildWhatsAppOrderMessage({
    orderNumber: order.number,
    locale,
    lines: order.lines.map((l) => ({
      nameEn: l.nameSnapshot.en,
      nameTe: l.nameSnapshot.te ?? null,
      variantLabel: l.variantLabel,
      quantity: l.quantity,
      subtotalPaise: l.subtotalPaise,
    })),
    subtotalPaise: order.amounts.subtotalPaise,
    deliveryPaise: order.amounts.shippingPaise,
    deliveryConfirmed: Boolean(order.amounts.deliveryConfirmed),
    deliveryLocation,
    config: settings,
  });

  const whatsappUrl = settings.businessNumber
    ? buildWhatsAppClickToChatUrl(settings.businessNumber, message)
    : null;

  return {
    id: String(order._id),
    orderNumber: order.number,
    status: order.status,
    deliveryLocation,
    subtotalPaise: order.amounts.subtotalPaise,
    shippingPaise: order.amounts.shippingPaise,
    totalPaise: order.amounts.totalPaise,
    message,
    whatsappUrl,
    createdAt: order.createdAt
      ? new Date(order.createdAt).toISOString()
      : new Date().toISOString(),
  };
}

export async function createOrReuseWhatsAppOrder(params: {
  lines: Array<{ productId: string; variantId: string; quantity: number }>;
  pincode: string;
  locale: "en" | "te";
  userId?: string | null;
  guestClientKey?: string | null;
  idempotencyKey?: string;
}): Promise<
  | {
      ok: true;
      reused: boolean;
      order: ReturnType<typeof formatOrderResponsePayload>;
    }
  | { ok: false; status: number; error: string }
> {
  await connectToDatabase();
  const settings = await getWhatsAppPublicSettings();

  if (!settings.enabled || !settings.businessNumber) {
    return {
      ok: false,
      status: 503,
      error:
        "WhatsApp ordering is not configured or enabled yet. Please contact the store administrator.",
    };
  }

  let pincodeResult;
  try {
    pincodeResult = await lookupDeliveryPincode(params.pincode);
  } catch (err: unknown) {
    if (err instanceof PincodeLookupUnavailableError) {
      return {
        ok: false,
        status: 503,
        error:
          "PIN code verification service is temporarily unavailable. Please try again in a moment.",
      };
    }
    throw err;
  }

  if (!pincodeResult.serviceable || !pincodeResult.district || !pincodeResult.state) {
    return {
      ok: false,
      status: 400,
      error:
        params.locale === "te"
          ? pincodeResult.messageTe
          : pincodeResult.messageEn,
    };
  }

  await expireStaleWhatsAppOrders();

  // Deduplicate & merge identical line items before DB validation
  const mergedMap = new Map<
    string,
    { productId: string; variantId: string; quantity: number }
  >();
  for (const raw of params.lines) {
    if (
      !mongoose.isValidObjectId(raw.productId) ||
      !mongoose.isValidObjectId(raw.variantId)
    ) {
      return { ok: false, status: 400, error: "Invalid product or variant reference." };
    }
    const key = `${raw.productId}:${raw.variantId}`;
    const existing = mergedMap.get(key);
    const nextQty = Math.min(20, (existing?.quantity ?? 0) + raw.quantity);
    mergedMap.set(key, {
      productId: raw.productId,
      variantId: raw.variantId,
      quantity: nextQty,
    });
  }

  const normalizedLines = Array.from(mergedMap.values());
  const productIds = Array.from(
    new Set(normalizedLines.map((l) => new mongoose.Types.ObjectId(l.productId)))
  );
  const variantIds = Array.from(
    new Set(normalizedLines.map((l) => new mongoose.Types.ObjectId(l.variantId)))
  );

  // Strictly block draft products and dev demo variants from ordering
  const [productDocs, variantDocs] = await Promise.all([
    ProductModel.find({
      _id: mongoose.trusted({ $in: productIds }),
      status: "published",
    })
      .select("_id slug name media status")
      .lean(),
    VariantModel.find({
      _id: mongoose.trusted({ $in: variantIds }),
      active: true,
      isDemoVariant: mongoose.trusted({ $ne: true }),
    })
      .select("_id productId label sku pricePaise stock active")
      .lean(),
  ]);

  const productMap = new Map(productDocs.map((p) => [String(p._id), p]));
  const variantMap = new Map(variantDocs.map((v) => [String(v._id), v]));

  const verifiedOrderLines: Array<{
    productId: mongoose.Types.ObjectId;
    variantId: mongoose.Types.ObjectId;
    nameSnapshot: { en: string; te: string | null };
    imageUrl: string | null;
    variantLabel: string;
    sku: string;
    pricePaise: number;
    quantity: number;
    subtotalPaise: number;
  }> = [];

  let subtotalPaise = 0;

  for (const line of normalizedLines) {
    const product = productMap.get(line.productId);
    const variant = variantMap.get(line.variantId);

    if (!product || !variant || String(variant.productId) !== line.productId) {
      return {
        ok: false,
        status: 400,
        error: "One or more selected products are no longer available.",
      };
    }

    if (typeof variant.pricePaise !== "number" || variant.pricePaise <= 0) {
      return {
        ok: false,
        status: 400,
        error: `Pricing for ${product.name.en} (${variant.label}) is not confirmed yet.`,
      };
    }

    if (typeof variant.stock === "number") {
      if (variant.stock <= 0) {
        return {
          ok: false,
          status: 409,
          error: `${product.name.en} (${variant.label}) is currently out of stock.`,
        };
      }
      if (variant.stock < line.quantity) {
        return {
          ok: false,
          status: 409,
          error: `Only ${variant.stock} packet(s) available for ${product.name.en} (${variant.label}).`,
        };
      }
    }

    const lineSubtotal = variant.pricePaise * line.quantity;
    subtotalPaise += lineSubtotal;
    const primaryImage =
      Array.isArray(product.media)
        ? product.media.find((m) => Boolean(m.url))?.url ?? null
        : null;

    verifiedOrderLines.push({
      productId: product._id,
      variantId: variant._id,
      nameSnapshot: {
        en: product.name.en,
        te: product.name.te ?? null,
      },
      imageUrl: primaryImage,
      variantLabel: variant.label,
      sku: variant.sku,
      pricePaise: variant.pricePaise,
      quantity: line.quantity,
      subtotalPaise: lineSubtotal,
    });
  }

  // Prevent duplicate orders via idempotency key or active matching fingerprint
  const fingerprint = computeCartFingerprint(
    normalizedLines,
    params.locale,
    pincodeResult.pincode
  );
  if (params.idempotencyKey) {
    const byIdem = await OrderModel.findOne({
      idempotencyKey: params.idempotencyKey,
    }).lean();
    if (byIdem) {
      return {
        ok: true,
        reused: true,
        order: formatOrderResponsePayload(byIdem, settings),
      };
    }
  }

  const recentWindow = new Date(Date.now() - 15 * 60 * 1000);
  if (params.userId || params.guestClientKey) {
    const existingPending = await OrderModel.findOne({
      ...(params.userId
        ? { userId: new mongoose.Types.ObjectId(params.userId) }
        : { guestClientKey: params.guestClientKey }),
      status: "pending_whatsapp",
      cartFingerprint: fingerprint,
      createdAt: mongoose.trusted({ $gte: recentWindow }),
    })
      .sort({ createdAt: -1 })
      .lean();

    if (existingPending) {
      return {
        ok: true,
        reused: true,
        order: formatOrderResponsePayload(existingPending, settings),
      };
    }
  }

  const orderNumber = await generateNextOrderNumber();
  const expiresAt = new Date(
    Date.now() + settings.orderExpiryHours * 60 * 60 * 1000
  );

  try {
    const created = await OrderModel.create({
      number: orderNumber,
      userId: params.userId ? new mongoose.Types.ObjectId(params.userId) : null,
      guestClientKey: params.userId ? null : params.guestClientKey ?? null,
      orderSource: "whatsapp",
      locale: params.locale,
      lines: verifiedOrderLines,
      cartFingerprint: fingerprint,
      addressSnapshot: {
        city: pincodeResult.district,
        district: pincodeResult.district,
        state: pincodeResult.state,
        pincode: pincodeResult.pincode,
      },
      amounts: {
        subtotalPaise,
        shippingPaise: 0,
        deliveryConfirmed: false,
        taxPaise: 0,
        totalPaise: subtotalPaise,
      },
      status: "pending_whatsapp",
      payment: {
        provider: "whatsapp_manual",
        status: "pending",
        signatureVerified: false,
      },
      stockDeducted: false,
      stockRestored: false,
      expiresAt,
      idempotencyKey: params.idempotencyKey ?? undefined,
    });

    return {
      ok: true,
      reused: false,
      order: formatOrderResponsePayload(created.toObject(), settings),
    };
  } catch (err: unknown) {
    const isDuplicateKey =
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: unknown }).code === 11000;

    if (isDuplicateKey && params.idempotencyKey) {
      const winner = await OrderModel.findOne({
        idempotencyKey: params.idempotencyKey,
      }).lean();
      if (winner) {
        return {
          ok: true,
          reused: true,
          order: formatOrderResponsePayload(winner, settings),
        };
      }
    }
    throw err;
  }
}

const STATUSES_REQUIRING_STOCK = new Set<OrderStatus>([
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "delivered",
  "paid",
  "out_for_delivery",
]);

export async function adminUpdateWhatsAppOrder(params: {
  orderId: string;
  adminId: string;
  patch: {
    status?: OrderStatus;
    shippingPaise?: number;
    deliveryConfirmed?: boolean;
    courier?: string | null;
    trackingNo?: string | null;
    internalNotes?: string;
    paymentStatus?:
      | "pending"
      | "created"
      | "verified_manual"
      | "paid"
      | "failed"
      | "refunded";
    paymentReference?: string | null;
  };
  request?: NextRequest;
}): Promise<
  | { ok: true; modifiedProductSlugs: string[] }
  | { ok: false; status: number; error: string }
> {
  await connectToDatabase();
  await expireStaleWhatsAppOrders();

  const existing = await OrderModel.findById(params.orderId).lean();
  if (!existing) {
    return { ok: false, status: 404, error: "Order not found." };
  }

  const nextStatus = params.patch.status ?? (existing.status as OrderStatus);

  if (
    existing.status === "expired" &&
    STATUSES_REQUIRING_STOCK.has(nextStatus)
  ) {
    return {
      ok: false,
      status: 409,
      error: "Cannot confirm an expired order.",
    };
  }

  const deductedSlugs: string[] = [];

  // 1. Deduct stock atomically once upon confirmation/fulfillment
  if (STATUSES_REQUIRING_STOCK.has(nextStatus) && !existing.stockDeducted) {
    const decremented: Array<{
      variantId: mongoose.Types.ObjectId;
      sku: string;
      qty: number;
      beforeStock: number;
      afterStock: number;
    }> = [];

    try {
      for (const line of existing.lines) {
        const variant = await VariantModel.findById(line.variantId)
          .select("_id productId sku stock active")
          .lean();

        if (!variant || !variant.active) {
          throw new Error(
            `Variant ${line.sku} (${line.nameSnapshot.en}) is unavailable or archived.`
          );
        }

        if (typeof variant.stock === "number") {
          const updatedBefore = await VariantModel.findOneAndUpdate(
            {
              _id: line.variantId,
              active: true,
              stock: mongoose.trusted({ $gte: line.quantity }),
            },
            { $inc: { stock: -line.quantity } },
            { returnDocument: "before" }
          ).lean();

          if (!updatedBefore) {
            throw new Error(
              `Insufficient stock for ${line.nameSnapshot.en} (${line.variantLabel}). Available: ${variant.stock}, required: ${line.quantity}.`
            );
          }

          decremented.push({
            variantId: line.variantId,
            sku: line.sku,
            qty: line.quantity,
            beforeStock: updatedBefore.stock ?? 0,
            afterStock: (updatedBefore.stock ?? 0) - line.quantity,
          });
        }
      }

      // Claim stockDeducted atomically to prevent concurrent double-deduction
      const claimed = await OrderModel.findOneAndUpdate(
        { _id: existing._id, stockDeducted: false },
        {
          $set: {
            stockDeducted: true,
            confirmedAt: existing.confirmedAt ?? new Date(),
          },
        },
        { returnDocument: "after" }
      );

      if (!claimed) {
        throw new Error("Order stock was already deducted concurrently.");
      }

      for (const d of decremented) {
        await writeOrderAudit({
          actorId: params.adminId,
          action: "variant.order_confirm_deduct",
          entity: "variant",
          entityId: String(d.variantId),
          before: { sku: d.sku, stock: d.beforeStock, orderNumber: existing.number },
          after: { sku: d.sku, stock: d.afterStock, delta: -d.qty, orderNumber: existing.number },
          request: params.request,
        });
      }
      deductedSlugs.push(...existing.lines.map((l) => String(l.productId)));
    } catch (err: unknown) {
      // Roll back partial deductions on failure
      for (const d of decremented) {
        await VariantModel.updateOne(
          { _id: d.variantId },
          { $inc: { stock: d.qty } }
        );
      }
      return {
        ok: false,
        status: 409,
        error:
          err instanceof Error
            ? err.message
            : "Stock validation failed during confirmation.",
      };
    }
  }

  // 2. Restore stock atomically once if a confirmed/deducted order is cancelled
  if (
    nextStatus === "cancelled" &&
    existing.stockDeducted &&
    !existing.stockRestored
  ) {
    const claimedRestore = await OrderModel.findOneAndUpdate(
      { _id: existing._id, stockDeducted: true, stockRestored: false },
      { $set: { stockRestored: true, cancelledAt: new Date() } },
      { returnDocument: "after" }
    );

    if (claimedRestore) {
      for (const line of existing.lines) {
        const currentVar = await VariantModel.findById(line.variantId)
          .select("stock sku")
          .lean();
        if (currentVar && typeof currentVar.stock === "number") {
          await VariantModel.updateOne(
            { _id: line.variantId },
            { $inc: { stock: line.quantity } }
          );
          await writeOrderAudit({
            actorId: params.adminId,
            action: "variant.order_cancel_restore",
            entity: "variant",
            entityId: String(line.variantId),
            before: {
              sku: currentVar.sku,
              stock: currentVar.stock,
              orderNumber: existing.number,
            },
            after: {
              sku: currentVar.sku,
              stock: currentVar.stock + line.quantity,
              delta: line.quantity,
              orderNumber: existing.number,
            },
            request: params.request,
          });
        }
      }
      deductedSlugs.push(...existing.lines.map((l) => String(l.productId)));
    }
  }

  // 3. Apply status, shipping/delivery, courier, payment verification & internal notes
  const nextShipping =
    typeof params.patch.shippingPaise === "number"
      ? params.patch.shippingPaise
      : existing.amounts.shippingPaise ?? 0;
  const nextDeliveryConfirmed =
    typeof params.patch.deliveryConfirmed === "boolean"
      ? params.patch.deliveryConfirmed
      : typeof params.patch.shippingPaise === "number"
        ? true
        : Boolean(existing.amounts.deliveryConfirmed);
  const nextTotal =
    existing.amounts.subtotalPaise + nextShipping + (existing.amounts.taxPaise ?? 0);

  const updateFields: Record<string, unknown> = {
    status: nextStatus,
    "amounts.shippingPaise": nextShipping,
    "amounts.deliveryConfirmed": nextDeliveryConfirmed,
    "amounts.totalPaise": nextTotal,
  };

  if (params.patch.courier !== undefined) {
    updateFields["shipment.courier"] = params.patch.courier;
  }
  if (params.patch.trackingNo !== undefined) {
    updateFields["shipment.trackingNo"] = params.patch.trackingNo;
  }
  if (params.patch.internalNotes !== undefined) {
    updateFields.internalNotes = params.patch.internalNotes;
  }
  if (params.patch.paymentStatus !== undefined) {
    updateFields["payment.status"] = params.patch.paymentStatus;
    if (
      params.patch.paymentStatus === "verified_manual" ||
      params.patch.paymentStatus === "paid"
    ) {
      updateFields["payment.verifiedBy"] = new mongoose.Types.ObjectId(
        params.adminId
      );
      updateFields["payment.verifiedAt"] = new Date();
    }
  }
  if (params.patch.paymentReference !== undefined) {
    updateFields["payment.reference"] = params.patch.paymentReference;
  }

  await OrderModel.updateOne({ _id: existing._id }, { $set: updateFields });

  await writeOrderAudit({
    actorId: params.adminId,
    action: "order.admin_update",
    entity: "order",
    entityId: String(existing._id),
    before: {
      number: existing.number,
      status: existing.status,
      shippingPaise: existing.amounts.shippingPaise,
      totalPaise: existing.amounts.totalPaise,
      paymentStatus: existing.payment?.status,
    },
    after: {
      number: existing.number,
      status: nextStatus,
      shippingPaise: nextShipping,
      totalPaise: nextTotal,
      paymentStatus: params.patch.paymentStatus ?? existing.payment?.status,
      courier: params.patch.courier ?? existing.shipment?.courier ?? null,
      trackingNo: params.patch.trackingNo ?? existing.shipment?.trackingNo ?? null,
    },
    request: params.request,
  });

  if (deductedSlugs.length > 0) {
    const affectedProducts = await ProductModel.find({
      _id: mongoose.trusted({
        $in: deductedSlugs.map((id) => new mongoose.Types.ObjectId(id)),
      }),
    })
      .select("slug")
      .lean();
    return { ok: true, modifiedProductSlugs: affectedProducts.map((p) => p.slug) };
  }

  return { ok: true, modifiedProductSlugs: [] };
}
