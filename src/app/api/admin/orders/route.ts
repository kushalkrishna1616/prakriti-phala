import { NextRequest, NextResponse } from "next/server";
import { recordAdminAudit, requireAdmin } from "@/lib/auth/admin";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { adminOrderUpdateSchema } from "@/lib/validation/admin";
import { sanitizeSearchQuery } from "@/lib/validation/catalog";
import { OrderModel } from "@/models/index";

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const q = sanitizeSearchQuery(searchParams.get("q") ?? "");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};
    if (status && status !== "all") {
      filter.status = status;
    }
    if (q) {
      const pattern = new RegExp(q, "i");
      filter.$or = [
        { number: pattern },
        { "addressSnapshot.name": pattern },
        { "addressSnapshot.pincode": pattern },
      ];
    }

    const orders = await OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      orders: orders.map((o) => ({
        id: String(o._id),
        number: o.number,
        status: o.status,
        amounts: o.amounts,
        linesCount: Array.isArray(o.lines) ? o.lines.length : 0,
        lines: o.lines ?? [],
        addressSnapshot: o.addressSnapshot,
        payment: {
          provider: o.payment?.provider ?? "razorpay",
          status: o.payment?.status ?? "created",
        },
        shipment: {
          courier: o.shipment?.courier ?? null,
          trackingNo: o.shipment?.trackingNo ?? null,
        },
        createdAt: o.createdAt,
      })),
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/orders failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load orders." },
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
    const parsed = adminOrderUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid order update." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const existing = await OrderModel.findById(parsed.data.orderId).lean();
    if (!existing) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    await OrderModel.updateOne(
      { _id: existing._id },
      {
        $set: {
          status: parsed.data.status,
          "shipment.courier": parsed.data.courier ?? existing.shipment?.courier ?? null,
          "shipment.trackingNo":
            parsed.data.trackingNo ?? existing.shipment?.trackingNo ?? null,
        },
      }
    );

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "order.status_update",
      entity: "order",
      entityId: String(existing._id),
      before: {
        status: existing.status,
        courier: existing.shipment?.courier ?? null,
        trackingNo: existing.shipment?.trackingNo ?? null,
      },
      after: {
        status: parsed.data.status,
        courier: parsed.data.courier ?? null,
        trackingNo: parsed.data.trackingNo ?? null,
      },
      request,
    });

    return NextResponse.json({ updated: true });
  } catch (err: unknown) {
    console.error(
      "PATCH /api/admin/orders failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update order status." },
      { status: 500 }
    );
  }
}
