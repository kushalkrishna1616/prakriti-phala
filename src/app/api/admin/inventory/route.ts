import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { recordAdminAudit, requireAdmin } from "@/lib/auth/admin";
import { revalidateStorefrontCatalog } from "@/lib/catalog/revalidation";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { adminInventoryUpdateSchema } from "@/lib/validation/admin";
import { sanitizeSearchQuery } from "@/lib/validation/catalog";
import { AuditLogModel, ProductModel, VariantModel } from "@/models/index";

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const q = sanitizeSearchQuery(searchParams.get("q") ?? "").toLowerCase();
    const filterMode = searchParams.get("filter") ?? "all";

    const [variants, products, historyLogs] = await Promise.all([
      VariantModel.find().sort({ stock: 1, sku: 1 }).lean(),
      ProductModel.find().select("_id slug name categorySlug status").lean(),
      AuditLogModel.find({ entity: "variant" })
        .sort({ at: -1 })
        .limit(40)
        .lean(),
    ]);

    const productMap = new Map(products.map((p) => [String(p._id), p]));

    let rows = variants.map((v) => {
      const prod = productMap.get(String(v.productId));
      const stockNum = typeof v.stock === "number" ? v.stock : null;
      const lowThreshold = v.lowStockAt ?? 5;
      const stockStatus: "unverified" | "out_of_stock" | "low_stock" | "in_stock" =
        stockNum === null
          ? "unverified"
          : stockNum <= 0
          ? "out_of_stock"
          : stockNum <= lowThreshold
          ? "low_stock"
          : "in_stock";

      return {
        id: String(v._id),
        productId: String(v.productId),
        productSlug: prod?.slug ?? "",
        productNameEn: prod?.name?.en ?? "Unknown Product",
        productNameTe: prod?.name?.te ?? null,
        categorySlug: prod?.categorySlug ?? "",
        productStatus: prod?.status ?? "draft",
        label: v.label,
        grams: v.grams,
        sku: v.sku,
        pricePaise: v.pricePaise,
        stock: stockNum,
        reserved: v.reserved ?? 0,
        lowStockAt: lowThreshold,
        active: v.active !== false,
        isDemoVariant: Boolean(v.isDemoVariant),
        stockStatus,
      };
    });

    if (q) {
      rows = rows.filter(
        (r) =>
          r.sku.toLowerCase().includes(q) ||
          r.productNameEn.toLowerCase().includes(q) ||
          r.label.toLowerCase().includes(q)
      );
    }

    if (filterMode === "low_stock") {
      rows = rows.filter((r) => r.stockStatus === "low_stock");
    } else if (filterMode === "out_of_stock") {
      rows = rows.filter((r) => r.stockStatus === "out_of_stock");
    } else if (filterMode === "active") {
      rows = rows.filter((r) => r.active);
    }

    return NextResponse.json({
      items: rows,
      history: historyLogs.map((h) => ({
        id: String(h._id),
        entityId: h.entityId ?? null,
        action: h.action,
        before: h.before ?? null,
        after: h.after ?? null,
        at: h.at,
      })),
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/inventory failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load inventory." },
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
    const parsed = adminInventoryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid stock update." },
        { status: 400 }
      );
    }

    const { variantId, stock, lowStockAt, active, reason } = parsed.data;
    if (!mongoose.isValidObjectId(variantId)) {
      return NextResponse.json({ error: "Invalid variant ID." }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await VariantModel.findById(variantId).lean();
    if (!existing) {
      return NextResponse.json({ error: "Variant not found." }, { status: 404 });
    }

    const product = await ProductModel.findById(existing.productId)
      .select("slug")
      .lean();

    const updateSet: Record<string, unknown> = { stock };
    if (typeof lowStockAt === "number") updateSet.lowStockAt = lowStockAt;
    if (typeof active === "boolean") updateSet.active = active;

    await VariantModel.updateOne({ _id: existing._id }, { $set: updateSet });

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "variant.stock_update",
      entity: "variant",
      entityId: String(existing._id),
      before: {
        sku: existing.sku,
        stock: existing.stock,
        lowStockAt: existing.lowStockAt,
        active: existing.active,
      },
      after: {
        sku: existing.sku,
        stock,
        lowStockAt: lowStockAt ?? existing.lowStockAt,
        active: active ?? existing.active,
        delta: typeof existing.stock === "number" ? stock - existing.stock : null,
        reason,
      },
      request,
    });

    revalidateStorefrontCatalog(product?.slug ? [product.slug] : []);

    return NextResponse.json({ updated: true, stock });
  } catch (err: unknown) {
    console.error(
      "PATCH /api/admin/inventory failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update inventory." },
      { status: 500 }
    );
  }
}
