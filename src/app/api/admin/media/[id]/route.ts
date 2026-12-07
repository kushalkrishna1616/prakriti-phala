import { NextRequest, NextResponse } from "next/server";
import { recordAdminAudit, requireAdmin } from "@/lib/auth/admin";
import { connectToDatabase } from "@/lib/db/mongoose";
import { deleteImageFromCloudinary } from "@/lib/media/cloudinary";
import { verifySameOrigin } from "@/lib/security/csrf";
import { objectIdStringSchema } from "@/lib/validation/auth";
import { MediaAssetModel } from "@/models/index";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  if (!objectIdStringSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid asset ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const asset = await MediaAssetModel.findById(id).lean();
    if (!asset) {
      return NextResponse.json({ error: "Media asset not found." }, { status: 404 });
    }

    await deleteImageFromCloudinary(asset.publicId);
    await MediaAssetModel.deleteOne({ _id: asset._id });

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "media.delete",
      entity: "media",
      entityId: id,
      before: { publicId: asset.publicId, url: asset.url },
      after: null,
      request,
    });

    return NextResponse.json({ deleted: true });
  } catch (err: unknown) {
    console.error(
      "DELETE /api/admin/media/[id] failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to delete media asset." },
      { status: 500 }
    );
  }
}
