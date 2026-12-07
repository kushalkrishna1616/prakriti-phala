import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { connectToDatabase } from "@/lib/db/mongoose";
import { isCloudinaryConfigured } from "@/lib/media/cloudinary";
import { MediaAssetModel } from "@/models/index";

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    const assets = await MediaAssetModel.find()
      .sort({ createdAt: -1 })
      .limit(120)
      .lean();

    return NextResponse.json({
      cloudinaryConfigured: isCloudinaryConfigured(),
      assets: assets.map((a) => ({
        id: String(a._id),
        publicId: a.publicId,
        url: a.url,
        folder: a.folder,
        format: a.format,
        width: a.width,
        height: a.height,
        bytes: a.bytes,
        originalFilename: a.originalFilename,
        createdAt: a.createdAt,
      })),
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/media failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load media library." },
      { status: 500 }
    );
  }
}
