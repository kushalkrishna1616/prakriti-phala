import mongoose, { Schema, type InferSchemaType } from "mongoose";

const CartLineSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variantId: {
      type: Schema.Types.ObjectId,
      ref: "Variant",
      required: true,
    },
    quantity: { type: Number, required: true, min: 1, max: 10 },
  },
  { _id: false }
);

const CartSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      sparse: true,
      unique: true,
    },
    guestToken: {
      type: String,
      default: null,
      sparse: true,
      unique: true,
    },
    lines: { type: [CartLineSchema], default: [] },
  },
  { timestamps: true, collection: "carts" }
);

export type CartDoc = InferSchemaType<typeof CartSchema>;

export const CartModel =
  (mongoose.models.Cart as mongoose.Model<CartDoc> | undefined) ||
  mongoose.model<CartDoc>("Cart", CartSchema);
