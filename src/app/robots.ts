import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/en",
          "/te",
          "/en/shop",
          "/te/shop",
          "/en/product/",
          "/te/product/",
          "/en/about",
          "/te/about",
          "/en/contact",
          "/te/contact",
          "/en/shipping-policy",
          "/te/shipping-policy",
          "/en/returns-policy",
          "/te/returns-policy",
          "/en/privacy-policy",
          "/te/privacy-policy",
          "/en/terms",
          "/te/terms",
          "/en/faq",
          "/te/faq",
        ],
        disallow: [
          "/admin",
          "/api/",
          "/en/account",
          "/te/account",
          "/en/cart",
          "/te/cart",
          "/en/wishlist",
          "/te/wishlist",
          "/en/login",
          "/te/login",
          "/en/register",
          "/te/register",
          "/en/forgot-password",
          "/te/forgot-password",
          "/en/reset-password",
          "/te/reset-password",
          "/en/verify-email",
          "/te/verify-email",
          "/en/search",
          "/te/search",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
