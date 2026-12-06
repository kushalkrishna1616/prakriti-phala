import mongoose, { Schema, type InferSchemaType } from "mongoose";

const SettingSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "global",
      trim: true,
    },
    shippingRules: {
      freeShippingThresholdPaise: { type: Number, default: null },
      flatRatePaise: { type: Number, default: null },
    },
    taxSettings: {
      gstInclusive: { type: Boolean, default: null },
      gstRatePercent: { type: Number, default: null },
    },
    storeDetails: {
      fssaiNumber: { type: String, default: null },
      gstin: { type: String, default: null },
      registeredAddress: { type: String, default: null },
      supportEmail: { type: String, default: null },
      whatsappUrl: { type: String, default: null },
    },
    announcementBar: {
      enabled: { type: Boolean, default: true },
      en: { type: String, default: "Free shipping above ₹[PLACEHOLDER]" },
      te: { type: String, default: "₹[PLACEHOLDER] పైబడిన ఆర్డర్లకు ఉచిత డెలివరీ" },
    },
  },
  { timestamps: true, collection: "settings" }
);

export type SettingDoc = InferSchemaType<typeof SettingSchema>;

export const SettingModel =
  (mongoose.models.Setting as mongoose.Model<SettingDoc> | undefined) ||
  mongoose.model<SettingDoc>("Setting", SettingSchema);
