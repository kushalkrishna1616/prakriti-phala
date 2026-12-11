import type { Metadata } from "next";
import { Mail, MapPin } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { WhatsAppGlyph } from "@/components/commerce/WhatsAppOrderButton";
import { PolicyPageView } from "@/components/legal/PolicyPageView";
import { JsonLd } from "@/components/seo/JsonLd";
import { getWhatsAppPublicSettings } from "@/lib/orders/whatsapp-order-service";
import { buildLocalizedMetadata, getSiteBaseUrl } from "@/lib/seo/metadata";
import { getPublicStorefrontSettings } from "@/lib/settings/storefront-settings";
import {
  buildWhatsAppClickToChatUrl,
  buildWhatsAppEnquiryMessage,
} from "@/lib/whatsapp/order-message";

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
    pathname: "/contact",
    title:
      lang === "te"
        ? "మమ్మల్ని సంప్రదించండి | ప్రకృతి ఫల"
        : "Contact Us | Prakriti Phala",
    description:
      lang === "te"
        ? "ఆర్డర్లు మరియు ఉత్పత్తుల సహాయం కోసం WhatsApp లేదా ఇమెయిల్ ద్వారా ప్రకృతి ఫల ను సంప్రదించండి."
        : "Reach Prakriti Phala for order support and enquiries via WhatsApp or configured support channels.",
  });
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  setRequestLocale(lang);

  const [storefront, whatsapp] = await Promise.all([
    getPublicStorefrontSettings(),
    getWhatsAppPublicSettings().catch(() => null),
  ]);

  const baseUrl = getSiteBaseUrl();
  const title = lang === "te" ? "మమ్మల్ని సంప్రదించండి" : "Contact Us";
  const whatsappUrl =
    whatsapp?.enabled && whatsapp.businessNumber
      ? buildWhatsAppClickToChatUrl(
          whatsapp.businessNumber,
          buildWhatsAppEnquiryMessage(lang)
        )
      : storefront.storeDetails.whatsappUrl;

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
              item: `${baseUrl}/${lang}/contact`,
            },
          ],
        }}
      />
      <PolicyPageView
        locale={lang}
        breadcrumbLabel={title}
        eyebrow={lang === "te" ? "సహాయం & సంప్రదింపు" : "Customer Support"}
        title={title}
        customBody={null}
        factualSections={[
          {
            heading:
              lang === "te"
                ? "ఆర్డర్ & ఉత్పత్తి సహాయం"
                : "Order & Catalogue Enquiries",
            body:
              lang === "te"
                ? "ఆర్డర్ నిర్ధారణ, డెలివరీ ఛార్జీలు మరియు ఉత్పత్తి సందేహాల కోసం దయచేసి మా అధికారిక WhatsApp లేదా సపోర్ట్ ఇమెయిల్ ఉపయోగించండి."
                : "For order confirmations, courier availability, and general questions, reach our store team directly via the verified channels below.",
          },
        ]}
        extraContent={
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-[14px] border border-[#167A45]/35 bg-[#167A45]/10 p-5 text-[#126237] hover:bg-[#167A45]/15 transition-colors"
              >
                <WhatsAppGlyph className="h-6 w-6 shrink-0" />
                <div>
                  <p className="font-semibold text-sm">WhatsApp Support</p>
                  <p className="text-xs">
                    {lang === "te"
                      ? "నేరుగా చాట్ ప్రారంభించండి"
                      : "Start a direct enquiry chat"}
                  </p>
                </div>
              </a>
            )}

            {storefront.storeDetails.supportEmail && (
              <a
                href={`mailto:${storefront.storeDetails.supportEmail}`}
                className="flex items-center gap-3 rounded-[14px] border border-ivory-300 bg-ivory-200/60 p-5 text-brown-900 hover:border-gold-500 transition-colors"
              >
                <Mail className="h-5 w-5 shrink-0 text-forest-700" />
                <div>
                  <p className="font-semibold text-sm">Support Email</p>
                  <p className="text-xs text-brown-700">
                    {storefront.storeDetails.supportEmail}
                  </p>
                </div>
              </a>
            )}

            {storefront.storeDetails.registeredAddress && (
              <div className="sm:col-span-2 flex items-start gap-3 rounded-[14px] border border-ivory-300 bg-ivory-200/60 p-5 text-brown-900">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-forest-700" />
                <div>
                  <p className="font-semibold text-sm">
                    {lang === "te" ? "నమోదిత చిరునామా" : "Registered Business Address"}
                  </p>
                  <p className="mt-1 text-sm text-brown-700 whitespace-pre-line">
                    {storefront.storeDetails.registeredAddress}
                  </p>
                </div>
              </div>
            )}
          </div>
        }
        pendingApprovalNotice={
          !storefront.storeDetails.supportEmail ||
          !storefront.storeDetails.registeredAddress
            ? lang === "te"
              ? "సపోర్ట్ ఇమెయిల్ మరియు వ్యాపార చిరునామా Store Settings లో నమోదు చేసిన తర్వాత ఇక్కడ ప్రదర్శించబడతాయి."
              : "Business contact email, physical address, and statutory registration numbers not yet entered in Store Settings await business-owner confirmation prior to commercial launch."
            : null
        }
      />
    </>
  );
}
