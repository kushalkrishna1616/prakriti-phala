const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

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

/**
 * Verifies binary magic bytes match an allowed raster image format
 * so MIME-spoofed payloads are rejected before reaching Cloudinary.
 */
export function verifyImageMagicBytes(
  buffer: Buffer,
  mimeType: string
): { ok: true } | { ok: false; error: string } {
  if (buffer.length < 12) {
    return { ok: false, error: "File is too small to be a valid image." };
  }

  const isJpeg =
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  const isWebp =
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";
  const ftyp = buffer.subarray(4, 12).toString("ascii");
  const isAvif =
    ftyp.startsWith("ftypavif") ||
    ftyp.startsWith("ftypavis") ||
    ftyp.startsWith("ftypmif1");

  const valid =
    (mimeType === "image/jpeg" && isJpeg) ||
    (mimeType === "image/png" && isPng) ||
    (mimeType === "image/webp" && isWebp) ||
    (mimeType === "image/avif" && isAvif);

  if (!valid) {
    return {
      ok: false,
      error:
        "File contents do not match an allowed image format (JPEG, PNG, WebP, or AVIF).",
    };
  }
  return { ok: true };
}
