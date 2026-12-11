import { NextRequest, NextResponse } from "next/server";
import { recordAdminAudit, requireAdmin } from "@/lib/auth/admin";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  isCloudinaryConfigured,
  uploadImageBufferToCloudinary,
  validateImageUploadInput,
  verifyImageMagicBytes,
} from "@/lib/media/cloudinary";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/ratelimit";
import { MediaAssetModel } from "@/models/index";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  const ip = getClientIp(request);
  const uploadLimit = await checkRateLimit(
    `rl:admin-upload:${authResult.admin.id}:${ip}`,
    25,
    60
  );
  if (!uploadLimit.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit reached. Please wait a minute and retry." },
      { status: 429 }
    );
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudinary credentials are not configured in .env.local yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to enable image uploads.",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderInput = formData.get("folder");
    const folder = folderInput === "categories" ? "categories" : "products";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    const validation = validateImageUploadInput({
      type: file.type,
      size: file.size,
    });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const magicCheck = verifyImageMagicBytes(buffer, file.type);
    if (!magicCheck.ok) {
      return NextResponse.json({ error: magicCheck.error }, { status: 400 });
    }

    const uploaded = await uploadImageBufferToCloudinary({
      buffer,
      folder,
    });

    await connectToDatabase();
    const saved = await MediaAssetModel.findOneAndUpdate(
      { publicId: uploaded.publicId },
      {
        $set: {
          url: uploaded.url,
          folder: uploaded.folder,
          format: uploaded.format,
          width: uploaded.width,
          height: uploaded.height,
          bytes: uploaded.bytes,
          originalFilename: file.name.slice(0, 120),
          uploadedBy: authResult.admin.id,
          uploadedByEmail: authResult.admin.email,
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "media.upload",
      entity: "media",
      entityId: String(saved._id),
      before: null,
      after: {
        publicId: uploaded.publicId,
        url: uploaded.url,
        bytes: uploaded.bytes,
      },
      request,
    });

    return NextResponse.json(
      {
        asset: {
          id: String(saved._id),
          publicId: saved.publicId,
          url: saved.url,
          format: saved.format,
          width: saved.width,
          height: saved.height,
          bytes: saved.bytes,
          originalFilename: saved.originalFilename,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error(
      "POST /api/admin/media/upload failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to upload image to Cloudinary." },
      { status: 500 }
    );
  }
}
