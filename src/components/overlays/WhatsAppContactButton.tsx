"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { WhatsAppGlyph } from "@/components/commerce/WhatsAppOrderButton";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import {
  buildWhatsAppClickToChatUrl,
  buildWhatsAppEnquiryMessage,
} from "@/lib/whatsapp/order-message";

/**
 * Floating WhatsApp general enquiry button placed on bottom-left (above MobileTabBar)
 * so it never overlaps the bottom-right ChatWidget, navigation, or cart controls.
 * Hidden automatically when no business WhatsApp number is configured.
 */
export function WhatsAppContactButton() {
  const locale = useLocale() as "en" | "te";
  const { whatsappSettings } = useStorePreview();

  if (!whatsappSettings?.enabled || !whatsappSettings.businessNumber) {
    return null;
  }

  const enquiryUrl = buildWhatsAppClickToChatUrl(
    whatsappSettings.businessNumber,
    buildWhatsAppEnquiryMessage(locale)
  );

  return (
    <a
      href={enquiryUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={
        locale === "te"
          ? "WhatsApp లో మమ్మల్ని సంప్రదించండి"
          : "Chat with Prakriti Phala on WhatsApp"
      }
      className="fixed bottom-20 left-4 z-30 inline-flex h-12 sm:h-12 items-center gap-2 rounded-full bg-[#167A45] px-4 text-xs sm:text-sm font-semibold text-ivory-100 shadow-lift border border-ivory-100/20 transition-transform hover:scale-[1.03] hover:bg-[#126237] sm:bottom-6 sm:left-6"
    >
      <WhatsAppGlyph className="h-5 w-5 shrink-0" />
      <span className="hidden sm:inline">
        {locale === "te" ? "WhatsApp సహాయం" : "WhatsApp Us"}
      </span>
    </a>
  );
}
