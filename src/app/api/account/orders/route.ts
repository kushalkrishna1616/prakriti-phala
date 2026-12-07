import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  expireStaleWhatsAppOrders,
  getWhatsAppPublicSettings,
} from "@/lib/orders/whatsapp-order-service";
import {
  buildWhatsAppClickToChatUrl,
  buildWhatsAppOrderMessage,
} from "@/lib/whatsapp/order-message";
import { OrderModel } from "@/models/index";

export async function GET() {
  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    await expireStaleWhatsAppOrders();
    const settings = await getWhatsAppPublicSettings();

    const orders = await OrderModel.find({
      userId: new mongoose.Types.ObjectId(authResult.user.id),
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json({
      orders: orders.map((o) => {
        const locale = (o.locale === "te" ? "te" : "en") as "en" | "te";
        const deliveryLocation =
          o.addressSnapshot?.pincode && o.addressSnapshot?.state
            ? {
                pincode: o.addressSnapshot.pincode,
                district:
                  o.addressSnapshot.district || o.addressSnapshot.city || "",
                state: o.addressSnapshot.state,
              }
            : null;
        const message = buildWhatsAppOrderMessage({
          orderNumber: o.number,
          locale,
          lines: o.lines.map((l) => ({
            nameEn: l.nameSnapshot.en,
            nameTe: l.nameSnapshot.te ?? null,
            variantLabel: l.variantLabel,
            quantity: l.quantity,
            subtotalPaise: l.subtotalPaise ?? l.pricePaise * l.quantity,
          })),
          subtotalPaise: o.amounts.subtotalPaise,
          deliveryPaise: o.amounts.shippingPaise ?? 0,
          deliveryConfirmed: Boolean(o.amounts.deliveryConfirmed),
          deliveryLocation,
          config: settings,
        });

        const whatsappUrl =
          settings.enabled && settings.businessNumber
            ? buildWhatsAppClickToChatUrl(settings.businessNumber, message)
            : null;

        return {
          id: String(o._id),
          number: o.number,
          orderSource: o.orderSource ?? "whatsapp",
          status: o.status,
          deliveryLocation,
          amounts: {
            subtotalPaise: o.amounts.subtotalPaise,
            shippingPaise: o.amounts.shippingPaise ?? 0,
            deliveryConfirmed: Boolean(o.amounts.deliveryConfirmed),
            totalPaise: o.amounts.totalPaise,
          },
          lines: (o.lines ?? []).map((l) => ({
            nameSnapshot: l.nameSnapshot,
            imageUrl: l.imageUrl ?? null,
            variantLabel: l.variantLabel,
            quantity: l.quantity,
            pricePaise: l.pricePaise,
            subtotalPaise: l.subtotalPaise ?? l.pricePaise * l.quantity,
          })),
          shipment: {
            courier: o.shipment?.courier ?? null,
            trackingNo: o.shipment?.trackingNo ?? null,
          },
          whatsappUrl,
          createdAt: o.createdAt,
        };
      }),
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/account/orders failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load your orders." },
      { status: 500 }
    );
  }
}
