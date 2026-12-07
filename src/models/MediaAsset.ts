import mongoose, { Schema, type InferSchemaType } from "mongoose";

const MediaAssetSchema = new Schema(
  {
    publicId: { type: String, required: true, unique: true, trim: true },
    url: { type: String, required: true, trim: true },
    folder: { type: String, default: "prakriti-phala/products", trim: true },
    format: { type: String, default: "webp", trim: true },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    bytes: { type: Number, default: 0 },
    originalFilename: { type: String, default: "" },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    uploadedByEmail: { type: String, default: null },
  },
  { timestamps: true, collection: "mediaAssets" }
);

export type MediaAssetDoc = InferSchemaType<typeof MediaAssetSchema>;

export const MediaAssetModel =
  (mongoose.models.MediaAsset as mongoose.Model<MediaAssetDoc> | undefined) ||
  mongoose.model<MediaAssetDoc>("MediaAsset", MediaAssetSchema);
