import mongoose, { Schema, type InferSchemaType } from "mongoose";

const NullableBilingualSchema = new Schema(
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

const MediaSlotSchema = new Schema(
  {
    id: { type: String, required: true },
    url: { type: String, default: null },
    publicId: { type: String, default: null },
    slot: {
      type: String,
      enum: ["pouch_front", "bowl_loose", "lifestyle", "label_back", "gallery"],
      required: true,
    },
    slotLabel: { type: NullableBilingualSchema, required: true },
    alt: { type: NullableBilingualSchema, required: true },
  },
  { _id: false }
);

const ProductSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9-]+$/,
    },
    name: { type: NullableBilingualSchema, required: true },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    categorySlug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      required: true,
      index: true,
    },
    tags: { type: [String], default: [] },
    aliases: { type: [String], default: [] },
    media: { type: [MediaSlotSchema], default: [] },
    content: {
      description: { type: NullableBilingualSchema, default: null },
      ingredients: { type: NullableBilingualSchema, default: null },
      suggestedUse: { type: NullableBilingualSchema, default: null },
      storage: { type: NullableBilingualSchema, default: null },
      shelfLife: { type: NullableBilingualSchema, default: null },
      nutrition: { type: NullableBilingualSchema, default: null },
      allergens: { type: NullableBilingualSchema, default: null },
      packagingNotes: { type: NullableBilingualSchema, default: null },
    },
    compliance: {
      intendedUse: { type: String, default: null },
      reviewed: { type: Boolean, required: true, default: false },
      licenceRef: { type: String, default: null },
    },
    featured: { type: Boolean, default: false, index: true },
    featuredPour: { type: Boolean, default: false, index: true },
    sortOrder: { type: Number, required: true, default: 0 },
    seo: {
      title: { type: String, default: null },
      description: { type: String, default: null },
    },
  },
  { timestamps: true, collection: "products" }
);

ProductSchema.index({ status: 1, categorySlug: 1, sortOrder: 1 });
ProductSchema.index({
  "name.en": "text",
  "name.te": "text",
  slug: "text",
  tags: "text",
  aliases: "text",
});

export type ProductDoc = InferSchemaType<typeof ProductSchema>;

export const ProductModel =
  (mongoose.models.Product as mongoose.Model<ProductDoc> | undefined) ||
  mongoose.model<ProductDoc>("Product", ProductSchema);
