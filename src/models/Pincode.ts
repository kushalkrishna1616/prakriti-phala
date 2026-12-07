import mongoose, { Schema, type InferSchemaType } from "mongoose";

const PincodeSchema = new Schema(
  {
    pincode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    district: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    stateNormalized: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    deliveryOffice: {
      type: Boolean,
      default: true,
    },
    source: {
      type: String,
      default: "india_post_directory",
    },
  },
  { timestamps: true, collection: "pincodes" }
);

export type PincodeDoc = InferSchemaType<typeof PincodeSchema>;

export const PincodeModel =
  (mongoose.models.Pincode as mongoose.Model<PincodeDoc> | undefined) ||
  mongoose.model<PincodeDoc>("Pincode", PincodeSchema);
