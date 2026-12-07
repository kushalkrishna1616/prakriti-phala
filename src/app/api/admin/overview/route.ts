import { NextResponse } from "next/server";
import {
  parseAllowlistedAdminEmails,
  requireAdmin,
} from "@/lib/auth/admin";
import { connectToDatabase } from "@/lib/db/mongoose";
import { isCloudinaryConfigured } from "@/lib/media/cloudinary";
import {
  expireStaleWhatsAppOrders,
  getWhatsAppPublicSettings,
} from "@/lib/orders/whatsapp-order-service";
import {
  AuditLogModel,
  CategoryModel,
  MediaAssetModel,
  OrderModel,
  ProductModel,
  UserModel,
  VariantModel,
} from "@/models/index";

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    await expireStaleWhatsAppOrders();

    const [
      totalProducts,
      publishedProducts,
      draftProducts,
      archivedProducts,
      totalCategories,
      visibleCategories,
      activeVariants,
      customerCount,
      orderCount,
      pendingWhatsAppOrders,
      confirmedOrders,
      mediaCount,
      whatsappSettings,
      recentLogs,
    ] = await Promise.all([
      ProductModel.countDocuments(),
      ProductModel.countDocuments({ status: "published" }),
      ProductModel.countDocuments({ status: "draft" }),
      ProductModel.countDocuments({ status: "archived" }),
      CategoryModel.countDocuments(),
      CategoryModel.countDocuments({ visible: true }),
      VariantModel.find({ active: true })
        .select("stock lowStockAt")
        .lean(),
      UserModel.countDocuments({ role: "customer" }),
      OrderModel.countDocuments(),
      OrderModel.countDocuments({ status: "pending_whatsapp" }),
      OrderModel.countDocuments({ status: "confirmed" }),
      MediaAssetModel.countDocuments(),
      getWhatsAppPublicSettings(),
      AuditLogModel.find().sort({ at: -1 }).limit(8).lean(),
    ]);

    let lowStockCount = 0;
    let outOfStockCount = 0;
    for (const v of activeVariants) {
      if (typeof v.stock === "number") {
        if (v.stock <= 0) {
          outOfStockCount += 1;
        } else if (v.stock <= (v.lowStockAt ?? 5)) {
          lowStockCount += 1;
        }
      }
    }

    return NextResponse.json({
      stats: {
        totalProducts,
        publishedProducts,
        draftProducts,
        archivedProducts,
        totalCategories,
        visibleCategories,
        activeVariants: activeVariants.length,
        lowStockCount,
        outOfStockCount,
        customerCount,
        orderCount,
        pendingWhatsAppOrders,
        confirmedOrders,
        mediaCount,
      },
      config: {
        allowlistedCount: parseAllowlistedAdminEmails().length,
        cloudinaryConfigured: isCloudinaryConfigured(),
        whatsappEnabled: whatsappSettings.enabled,
      },
      recentLogs: recentLogs.map((log) => ({
        id: String(log._id),
        action: log.action,
        entity: log.entity,
        entityId: log.entityId ?? null,
        at: log.at,
      })),
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/overview failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load dashboard overview." },
      { status: 500 }
    );
  }
}
