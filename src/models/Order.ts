import mongoose, { Schema, type InferSchemaType } from "mongoose";

export const ORDER_STATUS_VALUES = [
  "pending_whatsapp",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "expired",
  "pending_payment",
  "paid",
  "out_for_delivery",
  "refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUS_VALUES)[number];

const OrderNameSnapshotSchema = new Schema(
  {
    en: { type: String, required: true },
    te: { type: String, default: null },
  },
  { _id: false }
);

const OrderAmountsSchema = new Schema(
  {
    subtotalPaise: { type: Number, required: true, min: 0 },
    shippingPaise: { type: Number, required: true, default: 0, min: 0 },
    deliveryConfirmed: { type: Boolean, default: false },
    taxPaise: { type: Number, required: true, default: 0, min: 0 },
    totalPaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const OrderLineSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: Schema.Types.ObjectId, ref: "Variant", required: true },
    nameSnapshot: { type: OrderNameSnapshotSchema, required: true },
    imageUrl: { type: String, default: null },
    variantLabel: { type: String, required: true },
    sku: { type: String, required: true },
    pricePaise: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    subtotalPaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true, trim: true },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    guestClientKey: { type: String, default: null, index: true },
    orderSource: {
      type: String,
      enum: ["whatsapp", "razorpay", "manual"],
      default: "whatsapp",
      required: true,
      index: true,
    },
    locale: {
      type: String,
      enum: ["en", "te"],
      default: "en",
    },
    guestContact: {
      email: { type: String, default: null },
      phone: { type: String, default: null },
    },
    lines: { type: [OrderLineSchema], required: true },
    cartFingerprint: { type: String, default: null, index: true },
    addressSnapshot: {
      name: { type: String, default: "" },
      phone: { type: String, default: "" },
      line1: { type: String, default: "" },
      line2: { type: String, default: "" },
      city: { type: String, default: "" },
      district: { type: String, default: "" },
      state: { type: String, default: "" },
      pincode: { type: String, default: "" },
    },
    amounts: { type: OrderAmountsSchema, required: true },
    status: {
      type: String,
      enum: ORDER_STATUS_VALUES,
      default: "pending_whatsapp",
      required: true,
      index: true,
    },
    payment: {
      provider: {
        type: String,
        enum: ["whatsapp_manual", "razorpay"],
        default: "whatsapp_manual",
      },
      orderId: { type: String, default: null },
      paymentId: { type: String, default: null },
      status: {
        type: String,
        enum: ["pending", "created", "verified_manual", "paid", "failed", "refunded"],
        default: "pending",
      },
      reference: { type: String, default: null },
      verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
      verifiedAt: { type: Date, default: null },
      signatureVerified: { type: Boolean, default: false },
    },
    shipment: {
      courier: { type: String, default: null },
      trackingNo: { type: String, default: null },
      events: { type: [Schema.Types.Mixed], default: [] },
    },
    stockDeducted: { type: Boolean, default: false },
    stockRestored: { type: Boolean, default: false },
    confirmedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null, index: true },
    internalNotes: { type: String, default: "" },
    idempotencyKey: { type: String, sparse: true, unique: true },
  },
  { timestamps: true, collection: "orders" }
);

OrderSchema.index({ createdAt: -1, status: 1 });

export type OrderDoc = InferSchemaType<typeof OrderSchema>;

export const OrderModel =
  (mongoose.models.Order as mongoose.Model<OrderDoc> | undefined) ||
  mongoose.model<OrderDoc>("Order", OrderSchema);
