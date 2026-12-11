import type { MetadataRoute } from "next";
import { connectToDatabase } from "@/lib/db/mongoose";
import { getSiteBaseUrl } from "@/lib/seo/metadata";
import { CategoryModel, ProductModel } from "@/models/index";

export const dynamic = "force-dynamic";

const PUBLIC_PATHS = [
  "",
  "/shop",
  "/about",
  "/contact",
  "/shipping-policy",
  "/returns-policy",
  "/privacy-policy",
  "/terms",
  "/faq",
];

function localizedUrlSet(baseUrl: string, pathSuffix: string) {
  return {
    languages: {
      en: `${baseUrl}/en${pathSuffix}`,
      te: `${baseUrl}/te${pathSuffix}`,
    },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteBaseUrl();
  const entries: MetadataRoute.Sitemap = [];
  const now = new Date();

  for (const pathSuffix of PUBLIC_PATHS) {
    for (const locale of ["en", "te"] as const) {
      entries.push({
        url: `${baseUrl}/${locale}${pathSuffix}`,
        lastModified: now,
        changeFrequency: pathSuffix === "" ? "daily" : "weekly",
        priority: pathSuffix === "" ? 1.0 : pathSuffix === "/shop" ? 0.9 : 0.6,
        alternates: localizedUrlSet(baseUrl, pathSuffix),
      });
    }
  }

  const uri = process.env.MONGODB_URI?.trim();
  if (
    uri &&
    !uri.includes("<db_username>") &&
    !uri.includes("<db_password>")
  ) {
    try {
      await connectToDatabase();
      const [categories, publishedProducts] = await Promise.all([
        CategoryModel.find({ visible: true }).select("slug updatedAt").lean(),
        ProductModel.find({
          status: "published",
          "compliance.reviewed": true,
        })
          .select("slug updatedAt")
          .lean(),
      ]);

      for (const cat of categories) {
        const suffix = `/shop/${cat.slug}`;
        for (const locale of ["en", "te"] as const) {
          entries.push({
            url: `${baseUrl}/${locale}${suffix}`,
            lastModified: cat.updatedAt ? new Date(cat.updatedAt) : now,
            changeFrequency: "weekly",
            priority: 0.8,
            alternates: localizedUrlSet(baseUrl, suffix),
          });
        }
      }

      for (const prod of publishedProducts) {
        const suffix = `/product/${prod.slug}`;
        for (const locale of ["en", "te"] as const) {
          entries.push({
            url: `${baseUrl}/${locale}${suffix}`,
            lastModified: prod.updatedAt ? new Date(prod.updatedAt) : now,
            changeFrequency: "daily",
            priority: 0.85,
            alternates: localizedUrlSet(baseUrl, suffix),
          });
        }
      }
    } catch {
      // Return public routes cleanly if DB is temporarily unreachable
    }
  }

  return entries;
}
