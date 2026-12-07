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
          doc?.announcementBar?.en ?? "Free shipping above ₹[PLACEHOLDER]",
        announcementTe:
          doc?.announcementBar?.te ??
          "₹[PLACEHOLDER] పైబడిన ఆర్డర్లకు ఉచిత డెలివరీ",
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

    await SettingModel.findOneAndUpdate(
      { key: "global" },
      {
        $set: {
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
        },
      },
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
            shippingRules: before.shippingRules,
          }
        : null,
      after: {
        announcementBar: {
          enabled: d.announcementEnabled,
          en: d.announcementEn,
        },
        shippingRules: {
          freeShippingThresholdPaise: d.freeShippingThresholdPaise,
          flatRatePaise: d.flatRatePaise,
        },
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
