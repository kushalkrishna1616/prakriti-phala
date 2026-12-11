import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  return buildLocalizedMetadata({
    locale: lang,
    pathname: "/wishlist",
    title:
      lang === "te"
        ? "సేవ్ చేసిన ఇష్టాలు | ప్రకృతి ఫల"
        : "Saved Varieties | Prakriti Phala",
    description: "Your saved Prakriti Phala Podulu and Palukulu selections.",
    noindex: true,
  });
}

export default function WishlistLayout({ children }: { children: ReactNode }) {
  return children;
}
