import mongoose, { Schema, type InferSchemaType } from "mongoose";

const WishlistSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    productIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Product" }],
      default: [],
    },
  },
  { timestamps: true, collection: "wishlists" }
);

export type WishlistDoc = InferSchemaType<typeof WishlistSchema>;

export const WishlistModel =
  (mongoose.models.Wishlist as mongoose.Model<WishlistDoc> | undefined) ||
  mongoose.model<WishlistDoc>("Wishlist", WishlistSchema);
