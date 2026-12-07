import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { revalidateStorefrontCatalog } from "@/lib/catalog/revalidation";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  adminUpdateWhatsAppOrder,
  expireStaleWhatsAppOrders,
} from "@/lib/orders/whatsapp-order-service";
import { verifySameOrigin } from "@/lib/security/csrf";
import { sanitizeSearchQuery } from "@/lib/validation/catalog";
import { adminOrderPatchSchema } from "@/lib/validation/orders";
import { AuditLogModel, OrderModel, UserModel } from "@/models/index";

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    await expireStaleWhatsAppOrders();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const q = sanitizeSearchQuery(searchParams.get("q") ?? "");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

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
        { "lines.nameSnapshot.en": pattern },
        { "lines.sku": pattern },
      ];
    }

    if (dateFrom || dateTo) {
      const createdRange: Record<string, Date> = {};
      if (dateFrom && !Number.isNaN(Date.parse(dateFrom))) {
        createdRange.$gte = new Date(`${dateFrom}T00:00:00.000Z`);
      }
      if (dateTo && !Number.isNaN(Date.parse(dateTo))) {
        createdRange.$lte = new Date(`${dateTo}T23:59:59.999Z`);
      }
      if (Object.keys(createdRange).length > 0) {
        filter.createdAt = mongoose.trusted(createdRange);
      }
    }

    const orders = await OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(120)
      .lean();

    const userIds = Array.from(
      new Set(
        orders
          .map((o) => o.userId)
          .filter((id): id is mongoose.Types.ObjectId => Boolean(id))
      )
    );
    const orderIds = orders.map((o) => String(o._id));

    const [customers, orderHistoryLogs] = await Promise.all([
      userIds.length > 0
        ? UserModel.find({ _id: mongoose.trusted({ $in: userIds }) })
            .select("_id name email phone")
            .lean()
        : [],
      orderIds.length > 0
        ? AuditLogModel.find({
            entity: "order",
            entityId: mongoose.trusted({ $in: orderIds }),
          })
            .sort({ at: -1 })
            .limit(200)
            .lean()
        : [],
    ]);

    const customerMap = new Map(customers.map((c) => [String(c._id), c]));
    const historyMap = new Map<
      string,
      Array<{ id: string; action: string; before: unknown; after: unknown; at: Date }>
    >();

    for (const log of orderHistoryLogs) {
      if (!log.entityId) continue;
      const list = historyMap.get(log.entityId) ?? [];
      list.push({
        id: String(log._id),
        action: log.action,
        before: log.before ?? null,
        after: log.after ?? null,
        at: log.at,
      });
      historyMap.set(log.entityId, list);
    }

    return NextResponse.json({
      orders: orders.map((o) => {
        const cust = o.userId ? customerMap.get(String(o.userId)) : null;
        return {
          id: String(o._id),
          number: o.number,
          orderSource: o.orderSource ?? "whatsapp",
          locale: o.locale ?? "en",
          status: o.status,
          customer: cust
            ? { name: cust.name ?? "Customer", email: cust.email, phone: cust.phone ?? null }
            : null,
          amounts: {
            subtotalPaise: o.amounts.subtotalPaise,
            shippingPaise: o.amounts.shippingPaise ?? 0,
            deliveryConfirmed: Boolean(o.amounts.deliveryConfirmed),
            taxPaise: o.amounts.taxPaise ?? 0,
            totalPaise: o.amounts.totalPaise,
          },
          linesCount: Array.isArray(o.lines)
            ? o.lines.reduce((s, l) => s + l.quantity, 0)
            : 0,
          lines: (o.lines ?? []).map((l) => ({
            productId: String(l.productId),
            variantId: String(l.variantId),
            nameSnapshot: l.nameSnapshot,
            imageUrl: l.imageUrl ?? null,
            variantLabel: l.variantLabel,
            sku: l.sku,
            pricePaise: l.pricePaise,
            quantity: l.quantity,
            subtotalPaise: l.subtotalPaise ?? l.pricePaise * l.quantity,
          })),
          addressSnapshot: o.addressSnapshot,
          payment: {
            provider: o.payment?.provider ?? "whatsapp_manual",
            status: o.payment?.status ?? "pending",
            reference: o.payment?.reference ?? null,
            verifiedAt: o.payment?.verifiedAt ?? null,
          },
          shipment: {
            courier: o.shipment?.courier ?? null,
            trackingNo: o.shipment?.trackingNo ?? null,
          },
          stockDeducted: Boolean(o.stockDeducted),
          stockRestored: Boolean(o.stockRestored),
          internalNotes: o.internalNotes ?? "",
          expiresAt: o.expiresAt ?? null,
          confirmedAt: o.confirmedAt ?? null,
          cancelledAt: o.cancelledAt ?? null,
          createdAt: o.createdAt,
          history: historyMap.get(String(o._id)) ?? [],
        };
      }),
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
    const parsed = adminOrderPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid order update." },
        { status: 400 }
      );
    }

    const result = await adminUpdateWhatsAppOrder({
      orderId: parsed.data.orderId,
      adminId: authResult.admin.id,
      patch: parsed.data,
      request,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    if (result.modifiedProductSlugs.length > 0) {
      revalidateStorefrontCatalog(result.modifiedProductSlugs);
    }

    return NextResponse.json({ updated: true });
  } catch (err: unknown) {
    console.error(
      "PATCH /api/admin/orders failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update order." },
      { status: 500 }
    );
  }
}
