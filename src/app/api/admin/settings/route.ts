import { NextRequest, NextResponse } from "next/server";
import { recordAdminAudit, requireAdmin } from "@/lib/auth/admin";
import { revalidateStorefrontCatalog } from "@/lib/catalog/revalidation";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { adminSettingsSchema } from "@/lib/validation/admin";
import { SettingModel } from "@/models/index";

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    const doc = await SettingModel.findOne({ key: "global" }).lean();
    return NextResponse.json({
      settings: {
        announcementEnabled: doc?.announcementBar?.enabled ?? true,
        announcementEn:
          doc?.announcementBar?.en ??
          "Handcrafted Podulu & Palukulu · Direct ordering via WhatsApp across KA, TN & AP",
        announcementTe:
          doc?.announcementBar?.te ??
          "సంప్రదాయ పొడులు & పలుకులు · కర్ణాటక, తమిళనాడు, ఆంధ్రప్రదేశ్ కు డెలివరీ",
        freeShippingThresholdPaise:
          doc?.shippingRules?.freeShippingThresholdPaise ?? null,
        flatRatePaise: doc?.shippingRules?.flatRatePaise ?? null,
        gstInclusive: doc?.taxSettings?.gstInclusive ?? null,
        gstRatePercent: doc?.taxSettings?.gstRatePercent ?? null,
        fssaiNumber: doc?.storeDetails?.fssaiNumber ?? null,
        gstin: doc?.storeDetails?.gstin ?? null,
        registeredAddress: doc?.storeDetails?.registeredAddress ?? null,
        supportEmail: doc?.storeDetails?.supportEmail ?? null,
        whatsappUrl: doc?.storeDetails?.whatsappUrl ?? null,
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
        whatsappOrdering: {
          enabled: Boolean(doc?.whatsappOrdering?.enabled),
          businessNumber: doc?.whatsappOrdering?.businessNumber ?? null,
          orderExpiryHours: doc?.whatsappOrdering?.orderExpiryHours ?? 48,
          greetingEn:
            doc?.whatsappOrdering?.greetingEn ??
            "Hello! I would like to place an order.",
          greetingTe:
            doc?.whatsappOrdering?.greetingTe ??
            "నమస్కారం! నేను ఈ క్రింది ఆర్డర్ ఇవ్వాలనుకుంటున్నాను.",
          closingEn:
            doc?.whatsappOrdering?.closingEn ??
            "Please confirm availability, delivery charges and payment options.\n\nThank you!",
          closingTe:
            doc?.whatsappOrdering?.closingTe ??
            "దయచేసి లభ్యత, డెలివరీ ఛార్జీలు మరియు చెల్లింపు వివరాలను నిర్ధారించండి.\n\nధన్యవాదాలు!",
        },
      },
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/settings failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load store settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    const body: unknown = await request.json();
    const parsed = adminSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid settings update." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    await connectToDatabase();
    const before = await SettingModel.findOne({ key: "global" }).lean();

    const updateSet: Record<string, unknown> = {
      announcementBar: {
        enabled: d.announcementEnabled,
        en: d.announcementEn,
        te: d.announcementTe,
      },
      shippingRules: {
        freeShippingThresholdPaise: d.freeShippingThresholdPaise,
        flatRatePaise: d.flatRatePaise,
      },
      taxSettings: {
        gstInclusive: d.gstInclusive,
        gstRatePercent: d.gstRatePercent,
      },
      storeDetails: {
        fssaiNumber: d.fssaiNumber,
        gstin: d.gstin,
        registeredAddress: d.registeredAddress,
        supportEmail: d.supportEmail,
        whatsappUrl: d.whatsappUrl,
      },
    };

    if (d.policies) {
      updateSet.policies = {
        aboutEn: d.policies.aboutEn ?? null,
        aboutTe: d.policies.aboutTe ?? null,
        shippingEn: d.policies.shippingEn ?? null,
        shippingTe: d.policies.shippingTe ?? null,
        returnsEn: d.policies.returnsEn ?? null,
        returnsTe: d.policies.returnsTe ?? null,
        privacyEn: d.policies.privacyEn ?? null,
        privacyTe: d.policies.privacyTe ?? null,
        termsEn: d.policies.termsEn ?? null,
        termsTe: d.policies.termsTe ?? null,
      };
    }

    if (d.whatsappOrdering) {
      updateSet.whatsappOrdering = {
        enabled: d.whatsappOrdering.enabled,
        businessNumber: d.whatsappOrdering.businessNumber,
        orderExpiryHours: d.whatsappOrdering.orderExpiryHours,
        greetingEn: d.whatsappOrdering.greetingEn,
        greetingTe: d.whatsappOrdering.greetingTe,
        closingEn: d.whatsappOrdering.closingEn,
        closingTe: d.whatsappOrdering.closingTe,
      };
    }

    await SettingModel.findOneAndUpdate(
      { key: "global" },
      { $set: updateSet },
      { upsert: true }
    );

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "settings.update",
      entity: "settings",
      entityId: "global",
      before: before
        ? {
            announcementBar: before.announcementBar,
            whatsappOrdering: {
              enabled: before.whatsappOrdering?.enabled ?? false,
              businessNumber: before.whatsappOrdering?.businessNumber ?? null,
              orderExpiryHours: before.whatsappOrdering?.orderExpiryHours ?? 48,
            },
          }
        : null,
      after: {
        announcementBar: {
          enabled: d.announcementEnabled,
          en: d.announcementEn,
        },
        ...(d.whatsappOrdering
          ? {
              whatsappOrdering: {
                enabled: d.whatsappOrdering.enabled,
                businessNumber: d.whatsappOrdering.businessNumber,
                orderExpiryHours: d.whatsappOrdering.orderExpiryHours,
              },
            }
          : {}),
      },
      request,
    });

    revalidateStorefrontCatalog();

    return NextResponse.json({ updated: true });
  } catch (err: unknown) {
    console.error(
      "PATCH /api/admin/settings failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to save settings." },
      { status: 500 }
    );
  }
}
