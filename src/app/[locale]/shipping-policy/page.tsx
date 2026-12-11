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
    pathname: "/shipping-policy",
    title:
      lang === "te"
        ? "షిప్పింగ్ విధానం | ప్రకృతి ఫల"
        : "Shipping Policy | Prakriti Phala",
    description:
      lang === "te"
        ? "కర్ణాటక, తమిళనాడు మరియు ఆంధ్రప్రదేశ్ రాష్ట్రాలకు పిన్‌కోడ్ ఆధారిత డెలివరీ వివరాలు."
        : "Serviceable delivery states (Karnataka, Tamil Nadu & Andhra Pradesh) and WhatsApp shipping confirmation details.",
  });
}

export default async function ShippingPolicyPage({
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
      ? settings.policies.shippingTe || settings.policies.shippingEn
      : settings.policies.shippingEn;

  const baseUrl = getSiteBaseUrl();
  const title = lang === "te" ? "షిప్పింగ్ విధానం" : "Shipping Policy";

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
              item: `${baseUrl}/${lang}/shipping-policy`,
            },
          ],
        }}
      />
      <PolicyPageView
        locale={lang}
        breadcrumbLabel={title}
        eyebrow={lang === "te" ? "డెలివరీ సమాచారం" : "Delivery & Dispatch"}
        title={title}
        customBody={customBody}
        factualSections={
          lang === "te"
            ? [
                {
                  heading: "సేవా ప్రాంతాలు",
                  body: "ప్రస్తుతం కర్ణాటక, తమిళనాడు మరియు ఆంధ్రప్రదేశ్ రాష్ట్రాలలోని 6-అంకెల పిన్‌కోడ్‌లకు డెలివరీ అందుబాటులో ఉంది. మీ ఆర్డర్ ముందు పిన్‌కోడ్ తనిఖీ చేయబడుతుంది.",
                },
                {
                  heading: "డెలివరీ ఛార్జీలు & ట్రాకింగ్",
                  body: "ఖచ్చితమైన డెలివరీ ఛార్జీలు మరియు పంపే వివరాలు WhatsApp ద్వారా నిర్ధారించబడతాయి. ఆర్డర్ పంపిన తర్వాత ఖాతా → నా ఆర్డర్లు లో కొరియర్ ట్రాకింగ్ చూడవచ్చు.",
                },
              ]
            : [
                {
                  heading: "Supported Delivery Regions",
                  body: "Website ordering currently serves verified 6-digit India Post PIN codes across Karnataka, Tamil Nadu, and Andhra Pradesh. Availability is verified against our indexed postal directory before submitting an order.",
                },
                {
                  heading: "Shipping Charges & Dispatch Confirmation",
                  body: "Exact delivery charges and dispatch timelines are confirmed directly with you on WhatsApp after order review. Once dispatched, courier and tracking numbers are recorded in your Account → My Orders page.",
                },
              ]
        }
        pendingApprovalNotice={
          lang === "te"
            ? "ఉచిత డెలివరీ పరిమితి మరియు ఖచ్చితమైన డెలివరీ రోజులు స్టోర్ యజమాని Store Settings లో నిర్ధారించిన తర్వాత నవీకరించబడతాయి."
            : "Standard dispatch SLA windows and free-shipping thresholds require business-owner confirmation and can be edited in Admin Dashboard → Store Settings."
        }
      />
    </>
  );
}
