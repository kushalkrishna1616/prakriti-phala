import mongoose, { Schema, type InferSchemaType } from "mongoose";

const OrderLineSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: Schema.Types.ObjectId, ref: "Variant", required: true },
    nameSnapshot: {
      en: { type: String, required: true },
      te: { type: String, default: null },
    },
    variantLabel: { type: String, required: true },
    sku: { type: String, required: true },
    pricePaise: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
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
    guestContact: {
      email: { type: String, default: null },
      phone: { type: String, default: null },
    },
    lines: { type: [OrderLineSchema], required: true },
    addressSnapshot: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: { type: String, default: "" },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    amounts: {
      subtotalPaise: { type: Number, required: true, min: 0 },
      shippingPaise: { type: Number, required: true, min: 0 },
      taxPaise: { type: Number, required: true, min: 0 },
      totalPaise: { type: Number, required: true, min: 0 },
    },
    status: {
      type: String,
      enum: [
        "pending_payment",
        "paid",
        "packed",
        "shipped",
        "out_for_delivery",
        "delivered",
        "cancelled",
        "refunded",
      ],
      default: "pending_payment",
      required: true,
      index: true,
    },
    payment: {
      provider: { type: String, default: "razorpay" },
      orderId: { type: String, default: null },
      paymentId: { type: String, default: null },
      status: { type: String, default: "created" },
      signatureVerified: { type: Boolean, default: false },
    },
    shipment: {
      courier: { type: String, default: null },
      trackingNo: { type: String, default: null },
      events: { type: [Schema.Types.Mixed], default: [] },
    },
    idempotencyKey: { type: String, sparse: true, unique: true },
  },
  { timestamps: true, collection: "orders" }
);

export type OrderDoc = InferSchemaType<typeof OrderSchema>;

export const OrderModel =
  (mongoose.models.Order as mongoose.Model<OrderDoc> | undefined) ||
  mongoose.model<OrderDoc>("Order", OrderSchema);
