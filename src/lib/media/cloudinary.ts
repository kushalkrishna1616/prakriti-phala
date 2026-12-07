import "server-only";
import { v2 as cloudinary } from "cloudinary";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

function getConfiguredCloudinary() {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Cloudinary credentials are not configured in .env.local."
    );
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME!.trim(),
    api_key: process.env.CLOUDINARY_API_KEY!.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET!.trim(),
    secure: true,
  });
  return cloudinary;
}

export function validateImageUploadInput(file: {
  type: string;
  size: number;
}): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      error: "Only JPEG, PNG, WebP, and AVIF images are permitted.",
    };
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      ok: false,
      error: "Image file size must be between 1 byte and 8 MB.",
    };
  }
  return { ok: true };
}

export interface UploadedCloudinaryImage {
  publicId: string;
  url: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  folder: string;
}

export async function uploadImageBufferToCloudinary(params: {
  buffer: Buffer;
  folder?: string;
}): Promise<UploadedCloudinaryImage> {
  const client = getConfiguredCloudinary();
  const safeFolder = params.folder === "categories"
    ? "prakriti-phala/categories"
    : "prakriti-phala/products";

  return new Promise<UploadedCloudinaryImage>((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder: safeFolder,
        resource_type: "image",
        transformation: [
          {
            width: 1600,
            crop: "limit",
            quality: "auto:good",
            fetch_format: "auto",
          },
        ],
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new Error(error?.message || "Cloudinary upload returned empty result.")
          );
          return;
        }
        resolve({
          publicId: result.public_id,
          url: result.secure_url,
          format: result.format ?? "webp",
          width: result.width ?? 0,
          height: result.height ?? 0,
          bytes: result.bytes ?? 0,
          folder: safeFolder,
        });
      }
    );

    stream.end(params.buffer);
  });
}

export function createCloudinarySignedUploadParams(folderType: "products" | "categories") {
  const client = getConfiguredCloudinary();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder =
    folderType === "categories"
      ? "prakriti-phala/categories"
      : "prakriti-phala/products";
  const transformation = "w_1600,c_limit,q_auto:good,f_auto";

  const paramsToSign = {
    folder,
    timestamp,
    transformation,
  };

  const signature = client.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET!.trim()
  );

  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!.trim(),
    apiKey: process.env.CLOUDINARY_API_KEY!.trim(),
    timestamp,
    folder,
    transformation,
    signature,
  };
}

export async function deleteImageFromCloudinary(publicId: string): Promise<void> {
  if (!publicId || !isCloudinaryConfigured()) return;
  const client = getConfiguredCloudinary();
  await client.uploader.destroy(publicId, { resource_type: "image" });
}
