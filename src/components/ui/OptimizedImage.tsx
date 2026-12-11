"use client";

import Image, { type ImageProps } from "next/image";

/**
 * Injects Cloudinary automatic format & quality optimization (`f_auto,q_auto`)
 * when an uploaded image URL targets res.cloudinary.com without transformations.
 */
export function optimizeCloudinaryUrl(src: string): string {
  try {
    const parsed = new URL(src);
    if (parsed.hostname !== "res.cloudinary.com") return src;
    if (src.includes("/image/upload/f_auto") || src.includes("/image/upload/q_auto")) {
      return src;
    }
    return src.replace("/image/upload/", "/image/upload/f_auto,q_auto/");
  } catch {
    return src;
  }
}

function isNextImageConfiguredSource(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    return new URL(src).hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
}

export interface OptimizedImageProps
  extends Omit<ImageProps, "src" | "alt" | "unoptimized"> {
  src: string;
  alt: string;
}

export function OptimizedImage({
  src,
  alt,
  sizes,
  priority = false,
  ...rest
}: OptimizedImageProps) {
  const optimizedSrc = optimizeCloudinaryUrl(src);
  const nextCompatible = isNextImageConfiguredSource(optimizedSrc);

  return (
    <Image
      src={optimizedSrc}
      alt={alt}
      sizes={sizes ?? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
      priority={priority}
      loading={priority ? undefined : "lazy"}
      unoptimized={!nextCompatible}
      {...rest}
    />
  );
}
