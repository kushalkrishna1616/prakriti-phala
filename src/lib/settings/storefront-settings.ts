import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import type { WhatsAppPublicSettings } from "@/lib/orders/whatsapp-order-service";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp/order-message";
import { SettingModel } from "@/models/index";

export interface PublicAnnouncementConfig {
  enabled: boolean;
  en: string;
  te: string;
}

export interface PublicStoreDetails {
  fssaiNumber: string | null;
  gstin: string | null;
  registeredAddress: string | null;
  supportEmail: string | null;
  whatsappUrl: string | null;
}

export interface PublicPoliciesContent {
  aboutEn: string | null;
  aboutTe: string | null;
  shippingEn: string | null;
  shippingTe: string | null;
  returnsEn: string | null;
  returnsTe: string | null;
  privacyEn: string | null;
  privacyTe: string | null;
  termsEn: string | null;
  termsTe: string | null;
}

export interface PublicStorefrontSettings {
  announcementBar: PublicAnnouncementConfig | null;
  whatsappOrdering: WhatsAppPublicSettings;
  storeDetails: PublicStoreDetails;
  policies: PublicPoliciesContent;
}

const DEFAULT_WHATSAPP: WhatsAppPublicSettings = {
  enabled: false,
  businessNumber: null,
  orderExpiryHours: 48,
  greetingEn: "Hello! I would like to place an order.",
  greetingTe: "నమస్కారం! నేను ఈ క్రింది ఆర్డర్ ఇవ్వాలనుకుంటున్నాను.",
  closingEn:
    "Please confirm availability, delivery charges and payment options.\n\nThank you!",
  closingTe:
    "దయచేసి లభ్యత, డెలివరీ ఛార్జీలు మరియు చెల్లింపు వివరాలను నిర్ధారించండి.\n\nధన్యవాదాలు!",
};

function emptyStorefrontSettings(): PublicStorefrontSettings {
  return {
    announcementBar: null,
    whatsappOrdering: DEFAULT_WHATSAPP,
    storeDetails: {
      fssaiNumber: null,
      gstin: null,
      registeredAddress: null,
      supportEmail: null,
      whatsappUrl: null,
    },
    policies: {
      aboutEn: null,
      aboutTe: null,
      shippingEn: null,
      shippingTe: null,
      returnsEn: null,
      returnsTe: null,
      privacyEn: null,
      privacyTe: null,
      termsEn: null,
      termsTe: null,
    },
  };
}

export async function getPublicStorefrontSettings(): Promise<PublicStorefrontSettings> {
  const uri = process.env.MONGODB_URI?.trim();
  if (
    !uri ||
    uri.includes("<db_username>") ||
    uri.includes("<db_password>")
  ) {
    return emptyStorefrontSettings();
  }

  try {
    await connectToDatabase();
    const doc = await SettingModel.findOne({ key: "global" })
      .select("announcementBar whatsappOrdering storeDetails policies")
      .lean();

    const w = doc?.whatsappOrdering;
    const businessNumber = normalizeWhatsAppNumber(w?.businessNumber ?? null);

    return {
      announcementBar: doc?.announcementBar
        ? {
            enabled: Boolean(doc.announcementBar.enabled),
            en: doc.announcementBar.en ?? "",
            te: doc.announcementBar.te ?? "",
          }
        : null,
      whatsappOrdering: {
        enabled: Boolean(w?.enabled && businessNumber),
        businessNumber,
        orderExpiryHours:
          typeof w?.orderExpiryHours === "number" ? w.orderExpiryHours : 48,
        greetingEn: w?.greetingEn?.trim() || DEFAULT_WHATSAPP.greetingEn,
        greetingTe: w?.greetingTe?.trim() || DEFAULT_WHATSAPP.greetingTe,
        closingEn: w?.closingEn?.trim() || DEFAULT_WHATSAPP.closingEn,
        closingTe: w?.closingTe?.trim() || DEFAULT_WHATSAPP.closingTe,
      },
      storeDetails: {
        fssaiNumber: doc?.storeDetails?.fssaiNumber ?? null,
        gstin: doc?.storeDetails?.gstin ?? null,
        registeredAddress: doc?.storeDetails?.registeredAddress ?? null,
        supportEmail: doc?.storeDetails?.supportEmail ?? null,
        whatsappUrl: doc?.storeDetails?.whatsappUrl ?? null,
      },
      policies: {
        aboutEn: doc?.policies?.aboutEn ?? null,
        aboutTe: doc?.policies?.aboutTe ?? null,
        shippingEn: doc?.policies?.shippingEn ?? null,
        shippingTe: doc?.policies?.shippingTe ?? null,
        returnsEn: doc?.policies?.returnsEn ?? null,
        returnsTe: doc?.policies?.returnsTe ?? null,
        privacyEn: doc?.policies?.privacyEn ?? null,
        privacyTe: doc?.policies?.privacyTe ?? null,
        termsEn: doc?.policies?.termsEn ?? null,
        termsTe: doc?.policies?.termsTe ?? null,
      },
    };
  } catch {
    return emptyStorefrontSettings();
  }
}
