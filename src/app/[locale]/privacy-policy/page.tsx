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
    pathname: "/privacy-policy",
    title:
      lang === "te"
        ? "గోప్యతా విధానం | ప్రకృతి ఫల"
        : "Privacy Policy | Prakriti Phala",
    description:
      lang === "te"
        ? "ప్రకృతి ఫల కస్టమర్ ఖాతా, సంచి మరియు ఆర్డర్ వివరాల భద్రతా విధానం."
        : "How Prakriti Phala handles customer account, delivery PIN code, and WhatsApp order information securely.",
  });
}

export default async function PrivacyPolicyPage({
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
      ? settings.policies.privacyTe || settings.policies.privacyEn
      : settings.policies.privacyEn;

  const baseUrl = getSiteBaseUrl();
  const title = lang === "te" ? "గోప్యతా విధానం" : "Privacy Policy";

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
              item: `${baseUrl}/${lang}/privacy-policy`,
            },
          ],
        }}
      />
      <PolicyPageView
        locale={lang}
        breadcrumbLabel={title}
        eyebrow={lang === "te" ? "డేటా భద్రత" : "Privacy & Data Protection"}
        title={title}
        customBody={customBody}
        factualSections={
          lang === "te"
            ? [
                {
                  heading: "సేకరించే సమాచారం & WhatsApp గోప్యత",
                  body: "ఖాతా సృష్టి, సంచి సేవ్ మరియు ఆర్డర్ నిర్వహణకు అవసరమైన కనీస వివరాలను మాత్రమే భద్రపరుస్తాము. కస్టమర్ వ్యక్తిగత వివరాలను WhatsApp URL లో చేర్చము.",
                },
              ]
            : [
                {
                  heading: "Data Minimization & WhatsApp URL Privacy",
                  body: "We collect only essential details required for customer accounts, delivery addresses, and order management. Generated WhatsApp click-to-chat order messages contain only order reference numbers, items, quantities, prices, and verified delivery PIN location—never private account credentials.",
                },
                {
                  heading: "Session Security",
                  body: "Authentication uses encrypted HttpOnly cookies, Argon2 password hashing, and strict role-based isolation so customers can view only their own orders.",
                },
              ]
        }
        pendingApprovalNotice={
          lang === "te"
            ? "సంపూర్ణ చట్టపరమైన గోప్యతా నిబంధనలు వ్యాపార యజమాని ఆమోదం కోసం వేచి ఉన్నాయి."
            : "Formal legal privacy wording (data retention schedule & grievance officer details) requires business-owner and legal approval before commercial launch."
        }
      />
    </>
  );
}
