import mongoose, { Schema, type InferSchemaType } from "mongoose";

const VariantSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    label: { type: String, required: true, trim: true },
    grams: { type: Number, required: true, min: 1 },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    /** Stored strictly as integer paise (null until brand confirms pricing) */
    pricePaise: {
      type: Number,
      default: null,
      validate: {
        validator: (v: number | null) =>
          v === null || (Number.isInteger(v) && v >= 0),
        message: "pricePaise must be null or a non-negative integer",
      },
    },
    comparePaise: {
      type: Number,
      default: null,
      validate: {
        validator: (v: number | null) =>
          v === null || (Number.isInteger(v) && v >= 0),
        message: "comparePaise must be null or a non-negative integer",
      },
    },
    stock: {
      type: Number,
      default: null,
      validate: {
        validator: (v: number | null) =>
          v === null || (Number.isInteger(v) && v >= 0),
        message: "stock must be null or a non-negative integer",
      },
    },
    reserved: { type: Number, required: true, default: 0, min: 0 },
    lowStockAt: { type: Number, required: true, default: 5, min: 0 },
    isDefault: { type: Boolean, required: true, default: false },
    active: { type: Boolean, required: true, default: true },
    /** Separates development-only demo packs from verified production SKUs */
    isDemoVariant: { type: Boolean, required: true, default: true, index: true },
  },
  { timestamps: true, collection: "variants" }
);

VariantSchema.index({ productId: 1, active: 1, isDefault: -1 });

export type VariantDoc = InferSchemaType<typeof VariantSchema>;

export const VariantModel =
  (mongoose.models.Variant as mongoose.Model<VariantDoc> | undefined) ||
  mongoose.model<VariantDoc>("Variant", VariantSchema);
