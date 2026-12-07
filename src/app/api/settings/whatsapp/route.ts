import { NextResponse } from "next/server";
import { getWhatsAppPublicSettings } from "@/lib/orders/whatsapp-order-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const whatsapp = await getWhatsAppPublicSettings();
    return NextResponse.json({ whatsapp });
  } catch (err: unknown) {
    console.error(
      "GET /api/settings/whatsapp failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      {
        whatsapp: {
          enabled: false,
          businessNumber: null,
          orderExpiryHours: 48,
        },
      },
      { status: 200 }
    );
  }
}
