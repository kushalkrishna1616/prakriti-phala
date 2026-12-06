import mongoose, { Schema, type InferSchemaType } from "mongoose";

const ReviewSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true, maxlength: 1200 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
      index: true,
    },
  },
  { timestamps: true, collection: "reviews" }
);

ReviewSchema.index({ productId: 1, status: 1, createdAt: -1 });

export type ReviewDoc = InferSchemaType<typeof ReviewSchema>;

export const ReviewModel =
  (mongoose.models.Review as mongoose.Model<ReviewDoc> | undefined) ||
  mongoose.model<ReviewDoc>("Review", ReviewSchema);
