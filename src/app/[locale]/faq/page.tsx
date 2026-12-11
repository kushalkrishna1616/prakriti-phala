import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { FaqSection } from "@/components/home/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildLocalizedMetadata, getSiteBaseUrl } from "@/lib/seo/metadata";

export const dynamic = "force-static";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  return buildLocalizedMetadata({
    locale: lang,
    pathname: "/faq",
    title:
      lang === "te"
        ? "తరచుగా అడిగే ప్రశ్నలు | ప్రకృతి ఫల"
        : "Frequently Asked Questions | Prakriti Phala",
    description:
      lang === "te"
        ? "ప్రకృతి ఫల పొడులు, పలుకులు, పిన్‌కోడ్ డెలివరీ మరియు WhatsApp ఆర్డరింగ్ గురించి సందేహాలు & సమాధానాలు."
        : "Answers to common questions about ordering via WhatsApp, weight variants, and delivery across Karnataka, Tamil Nadu & Andhra Pradesh.",
  });
}

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  setRequestLocale(lang);

  const baseUrl = getSiteBaseUrl();
  const title = lang === "te" ? "తరచుగా అడిగే ప్రశ్నలు" : "FAQ";

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: lang === "te" ? "హోమ్" : "Home",
              item: `${baseUrl}/${lang}`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: title,
              item: `${baseUrl}/${lang}/faq`,
            },
          ],
        }}
      />
      <FaqSection />
    </>
  );
}
