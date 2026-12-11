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
    policies: {
      aboutEn: { type: String, default: null },
      aboutTe: { type: String, default: null },
      shippingEn: { type: String, default: null },
      shippingTe: { type: String, default: null },
      returnsEn: { type: String, default: null },
      returnsTe: { type: String, default: null },
      privacyEn: { type: String, default: null },
      privacyTe: { type: String, default: null },
      termsEn: { type: String, default: null },
      termsTe: { type: String, default: null },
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
      en: {
        type: String,
        default: "Handcrafted Podulu & Palukulu · Direct WhatsApp Ordering across KA, TN & AP",
      },
      te: {
        type: String,
        default: "సంప్రదాయ పొడులు & పలుకులు · కర్ణాటక, తమిళనాడు, ఆంధ్రప్రదేశ్ కు WhatsApp ఆర్డరింగ్",
      },
    },
  },
  { timestamps: true, collection: "settings" }
);

export type SettingDoc = InferSchemaType<typeof SettingSchema>;

export const SettingModel =
  (mongoose.models.Setting as mongoose.Model<SettingDoc> | undefined) ||
  mongoose.model<SettingDoc>("Setting", SettingSchema);
