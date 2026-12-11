import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PolicyPageView } from "@/components/legal/PolicyPageView";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildLocalizedMetadata, getSiteBaseUrl } from "@/lib/seo/metadata";
import { getPublicStorefrontSettings } from "@/lib/settings/storefront-settings";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  return buildLocalizedMetadata({
    locale: lang,
    pathname: "/about",
    title:
      lang === "te"
        ? "మా గురించి | ప్రకృతి ఫల (Prakriti Phala)"
        : "About Us | Prakriti Phala (ప్రకృతి ఫల)",
    description:
      lang === "te"
        ? "ప్రకృతి ఫల సంప్రదాయ భారతీయ పొడులు మరియు పలుకుల గురించి తెలుసుకోండి."
        : "Learn about Prakriti Phala and our traditional Indian Podulu and Palukulu.",
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  setRequestLocale(lang);

  const settings = await getPublicStorefrontSettings();
  const customBody =
    lang === "te"
      ? settings.policies.aboutTe || settings.policies.aboutEn
      : settings.policies.aboutEn;

  const baseUrl = getSiteBaseUrl();
  const title = lang === "te" ? "మా గురించి" : "About Prakriti Phala";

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
              item: `${baseUrl}/${lang}/about`,
            },
          ],
        }}
      />
      <PolicyPageView
        locale={lang}
        breadcrumbLabel={title}
        eyebrow={lang === "te" ? "ప్రకృతి ఫల" : "Our Story"}
        title={title}
        customBody={customBody}
        factualSections={
          lang === "te"
            ? [
                {
                  heading: "సంప్రదాయ భారతీయ వంటగది సేకరణ",
                  body: "ప్రకృతి ఫల సంప్రదాయ పద్ధతిలో తయారుచేసిన భారతీయ పొడులు (Podulu) మరియు పలుకులు (Palukulu) అందిస్తుంది.",
                },
              ]
            : [
                {
                  heading: "Traditional Indian Podulu & Palukulu",
                  body: "Prakriti Phala presents small-batch Indian spice powders (Podulu) and traditional flakes (Palukulu), managed with transparent pricing and direct WhatsApp ordering.",
                },
              ]
        }
        pendingApprovalNotice={
          lang === "te"
            ? "సంపూర్ణ కుటుంబ/సంస్థ చరిత్ర మరియు తయారీ వివరాలు బ్రాండ్ నిర్వాహకులు Store Settings నుండి ప్రచురించిన తర్వాత ఇక్కడ కనిపిస్తాయి."
            : "Detailed founder background, preparation notes, and sourcing statements require store-owner approval and can be published anytime from Admin Dashboard → Store Settings."
        }
      />
    </>
  );
}
