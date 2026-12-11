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
    pathname: "/returns-policy",
    title:
      lang === "te"
        ? "రిటర్న్ & రీఫండ్ విధానం | ప్రకృతి ఫల"
        : "Return & Refund Policy | Prakriti Phala",
    description:
      lang === "te"
        ? "ప్రకృతి ఫల ఆర్డర్ రద్దు, రిటర్న్ మరియు రీఫండ్ నిబంధనలు."
        : "Order cancellation, return, and refund policy details for Prakriti Phala.",
  });
}

export default async function ReturnsPolicyPage({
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
      ? settings.policies.returnsTe || settings.policies.returnsEn
      : settings.policies.returnsEn;

  const baseUrl = getSiteBaseUrl();
  const title =
    lang === "te" ? "రిటర్న్ & రీఫండ్ విధానం" : "Return & Refund Policy";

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
              item: `${baseUrl}/${lang}/returns-policy`,
            },
          ],
        }}
      />
      <PolicyPageView
        locale={lang}
        breadcrumbLabel={title}
        eyebrow={lang === "te" ? "వినియోగదారుల నిబంధనలు" : "Store Policy"}
        title={title}
        customBody={customBody}
        factualSections={
          lang === "te"
            ? [
                {
                  heading: "ఆర్డర్ నిర్ధారణకు ముందు రద్దు",
                  body: "మీరు WhatsApp ద్వారా ఆర్డర్ పంపిన తర్వాత కూడా నిర్వాహకులు నిర్ధారించే వరకు ఎటువంటి నిల్వ లేదా చెల్లింపు నిర్ధారణ జరగదు.",
                },
              ]
            : [
                {
                  heading: "Pre-Confirmation Cancellations",
                  body: "Orders placed via WhatsApp remain in Pending Confirmation status until confirmed with our store team. If you wish to change or cancel a pending request before confirmation, simply notify us on WhatsApp.",
                },
              ]
        }
        pendingApprovalNotice={
          lang === "te"
            ? "పూర్తి రిటర్న్ విండో, దెబ్బతిన్న ఉత్పత్తుల భర్తీ మరియు రీఫండ్ నిబంధనలు న్యాయ సమీక్ష & స్టోర్ యజమాని ఆమోదం కోసం వేచి ఉన్నాయి."
            : "Damaged-item replacement rules, return window eligibility for perishable food packs, and refund timelines require business-owner approval and legal sign-off in Store Settings prior to launch."
        }
      />
    </>
  );
}
