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
    pathname: "/terms",
    title:
      lang === "te"
        ? "నిబంధనలు & షరతులు | ప్రకృతి ఫల"
        : "Terms & Conditions | Prakriti Phala",
    description:
      lang === "te"
        ? "ప్రకృతి ఫల వెబ్‌సైట్ మరియు WhatsApp ఆర్డరింగ్ వినియోగ నిబంధనలు."
        : "Terms and conditions governing ordering and storefront use on Prakriti Phala.",
  });
}

export default async function TermsPage({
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
      ? settings.policies.termsTe || settings.policies.termsEn
      : settings.policies.termsEn;

  const baseUrl = getSiteBaseUrl();
  const title = lang === "te" ? "నిబంధనలు & షరతులు" : "Terms & Conditions";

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
              item: `${baseUrl}/${lang}/terms`,
            },
          ],
        }}
      />
      <PolicyPageView
        locale={lang}
        breadcrumbLabel={title}
        eyebrow={lang === "te" ? "నిబంధనలు" : "Terms of Use"}
        title={title}
        customBody={customBody}
        factualSections={
          lang === "te"
            ? [
                {
                  heading: "ఆర్డర్ నిర్ధారణ & ధరలు",
                  body: "అన్ని ధరలు మరియు స్టాక్ లభ్యత సర్వర్ వద్ద నిర్ధారించబడతాయి. స్టోర్ నిర్వాహకులు WhatsApp ద్వారా ఆర్డర్‌ను ఆమోదించిన తర్వాత మాత్రమే ఆర్డర్ ఖరారు అవుతుంది.",
                },
              ]
            : [
                {
                  heading: "Order Confirmation & Pricing Integrity",
                  body: "Product availability, pack prices, and delivery eligibility (Karnataka, Tamil Nadu & Andhra Pradesh) are validated on the server. Submitting a WhatsApp order request creates a Pending Confirmation reference and does not bind dispatch until confirmed by an authorized administrator.",
                },
              ]
        }
        pendingApprovalNotice={
          lang === "te"
            ? "సంపూర్ణ చట్టపరమైన నిబంధనలు స్టోర్ యజమాని మరియు న్యాయ సమీక్ష కోసం వేచి ఉన్నాయి."
            : "Complete legal terms, governing jurisdiction, and statutory seller disclosures require business-owner approval and can be published in Admin Dashboard → Store Settings."
        }
      />
    </>
  );
}
