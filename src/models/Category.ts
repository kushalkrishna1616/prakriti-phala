import mongoose, { Schema, type InferSchemaType } from "mongoose";

const BilingualTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    te: { type: String, default: null, trim: true },
    teReviewStatus: {
      type: String,
      enum: ["draft", "placeholder", "verified"],
      default: "draft",
    },
  },
  { _id: false }
);

const CategorySchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9-]+$/,
    },
    name: { type: BilingualTextSchema, required: true },
    intro: { type: BilingualTextSchema, required: true },
    image: { type: String, default: null },
    imagePlaceholderLabel: { type: String, default: "" },
    sortOrder: { type: Number, required: true, default: 0, index: true },
    visible: { type: Boolean, required: true, default: true, index: true },
    filterConfig: { type: Schema.Types.Mixed, default: () => ({}) },
  },
  { timestamps: true, collection: "categories" }
);

export type CategoryDoc = InferSchemaType<typeof CategorySchema>;

export const CategoryModel =
  (mongoose.models.Category as mongoose.Model<CategoryDoc> | undefined) ||
  mongoose.model<CategoryDoc>("Category", CategorySchema);
