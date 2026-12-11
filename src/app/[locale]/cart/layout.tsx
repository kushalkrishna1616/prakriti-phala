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
    pathname: "/cart",
    title:
      lang === "te"
        ? "షాపింగ్ సంచి | ప్రకృతి ఫల"
        : "Shopping Bag | Prakriti Phala",
    description:
      "Review selected varieties, verify your delivery PIN code, and place your order via WhatsApp.",
    noindex: true,
  });
}

export default function CartLayout({ children }: { children: ReactNode }) {
  return children;
}
