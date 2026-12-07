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
    seq: { type: Number, default: 0 },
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
    whatsappOrdering: {
      enabled: { type: Boolean, default: false },
      businessNumber: { type: String, default: null, trim: true },
      orderExpiryHours: { type: Number, default: 48, min: 1, max: 720 },
      greetingEn: {
        type: String,
        default: "Hello! I would like to place an order.",
      },
      greetingTe: {
        type: String,
        default: "నమస్కారం! నేను ఈ క్రింది ఆర్డర్ ఇవ్వాలనుకుంటున్నాను.",
      },
      closingEn: {
        type: String,
        default:
          "Please confirm availability, delivery charges and payment options.\n\nThank you!",
      },
      closingTe: {
        type: String,
        default:
          "దయచేసి లభ్యత, డెలివరీ ఛార్జీలు మరియు చెల్లింపు వివరాలను నిర్ధారించండి.\n\nధన్యవాదాలు!",
      },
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
