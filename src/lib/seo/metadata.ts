import type { Metadata } from "next";

export function getSiteBaseUrl(): string {
  const explicit =
    process.env.SITE_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  if (vercelHost) {
    const cleanHost = vercelHost.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    return `https://${cleanHost}`;
  }

  return "http://localhost:3000";
}

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === "/") return "";
  return pathname.startsWith("/") ? pathname : `/${pathname}`;
}

export interface LocalizedMetadataInput {
  locale: "en" | "te";
  pathname: string;
  title: string;
  description: string;
  imageUrl?: string | null;
  type?: "website" | "article";
  noindex?: boolean;
}

export function buildLocalizedMetadata(
  input: LocalizedMetadataInput
): Metadata {
  const baseUrl = getSiteBaseUrl();
  const cleanPath = normalizePathname(input.pathname);
  const canonicalUrl = `${baseUrl}/${input.locale}${cleanPath}`;
  const enUrl = `${baseUrl}/en${cleanPath}`;
  const teUrl = `${baseUrl}/te${cleanPath}`;

  return {
    title: input.title,
    description: input.description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: enUrl,
        te: teUrl,
        "x-default": enUrl,
      },
    },
    openGraph: {
      title: input.title,
      description: input.description,
      url: canonicalUrl,
      siteName: "Prakriti Phala (ప్రకృతి ఫల)",
      locale: input.locale === "te" ? "te_IN" : "en_IN",
      alternateLocale: [input.locale === "te" ? "en_IN" : "te_IN"],
      type: input.type ?? "website",
      ...(input.imageUrl
        ? {
            images: [
              {
                url: input.imageUrl,
                alt: input.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: input.imageUrl ? "summary_large_image" : "summary",
      title: input.title,
      description: input.description,
      ...(input.imageUrl ? { images: [input.imageUrl] } : {}),
    },
    robots: input.noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
  };
}
