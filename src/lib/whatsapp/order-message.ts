export interface WhatsAppOrderMessageLine {
  nameEn: string;
  nameTe?: string | null;
  variantLabel: string;
  quantity: number;
  subtotalPaise: number;
}

export interface WhatsAppMessageConfig {
  greetingEn?: string | null;
  greetingTe?: string | null;
  closingEn?: string | null;
  closingTe?: string | null;
}

export interface WhatsAppDeliveryLocation {
  pincode: string;
  district: string;
  state: string;
}

/**
 * Normalizes a business WhatsApp phone number to digits-only format with country code
 * (required by https://wa.me/<digits>). Supports Indian mobile numbers entered with
 * or without +91 / 91 / leading 0 (e.g. 98XXXXXXXX, 098XXXXXXXX, +91 98XXXXXXXX -> 9198XXXXXXXX).
 * Never hardcodes a fallback phone number.
 */
export function normalizeWhatsAppNumber(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  // 10-digit Indian mobile number (starts with 6-9) -> prepend 91
  if (/^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  // 11-digit Indian local format with leading 0 (0 + 10-digit mobile) -> replace 0 with 91
  if (/^0[6-9]\d{9}$/.test(digits)) {
    return `91${digits.slice(1)}`;
  }
  // 12-digit Indian number with 91 prefix
  if (/^91[6-9]\d{9}$/.test(digits)) {
    return digits;
  }

  // Other international numbers must not start with 0 and must be 8-15 digits
  if (digits.startsWith("0") || digits.length < 8 || digits.length > 15) {
    return null;
  }
  return digits;
}

export function formatRupeesFromPaise(paise: number): string {
  const safe = Math.max(0, Math.round(paise));
  const rupees = safe / 100;
  return Number.isInteger(rupees)
    ? `₹${rupees}`
    : `₹${rupees.toFixed(2)}`;
}

export function buildWhatsAppOrderMessage(params: {
  orderNumber: string;
  locale: "en" | "te";
  lines: WhatsAppOrderMessageLine[];
  subtotalPaise: number;
  deliveryPaise?: number | null;
  deliveryConfirmed?: boolean;
  deliveryLocation?: WhatsAppDeliveryLocation | null;
  config?: WhatsAppMessageConfig;
}): string {
  const isTe = params.locale === "te";
  const totalItems = params.lines.reduce((sum, l) => sum + l.quantity, 0);

  const greeting = isTe
    ? params.config?.greetingTe?.trim() ||
      "నమస్కారం! నేను ఈ క్రింది ఆర్డర్ ఇవ్వాలనుకుంటున్నాను."
    : params.config?.greetingEn?.trim() ||
      "Hello! I would like to place an order.";

  const closing = isTe
    ? params.config?.closingTe?.trim() ||
      "దయచేసి లభ్యత, డెలివరీ ఛార్జీలు మరియు చెల్లింపు వివరాలను నిర్ధారించండి.\n\nధన్యవాదాలు!"
    : params.config?.closingEn?.trim() ||
      "Please confirm availability, delivery charges and payment options.\n\nThank you!";

  const itemBlocks = params.lines.map((line, index) => {
    const title = isTe && line.nameTe ? line.nameTe : line.nameEn;
    const priceStr = formatRupeesFromPaise(line.subtotalPaise);
    if (isTe) {
      return [
        `${index + 1}. ${title}`,
        `బరువు: ${line.variantLabel}`,
        `పరిమాణం: ${line.quantity} ప్యాకెట్(లు)`,
        `ధర: ${priceStr}`,
      ].join("\n");
    }
    const packetWord = line.quantity === 1 ? "packet" : "packets";
    return [
      `${index + 1}. ${title}`,
      `Weight: ${line.variantLabel}`,
      `Quantity: ${line.quantity} ${packetWord}`,
      `Price: ${priceStr}`,
    ].join("\n");
  });

  const deliveryLine = params.deliveryConfirmed
    ? `${isTe ? "*డెలివరీ ఛార్జీలు:*" : "*Delivery Charges:*"} ${formatRupeesFromPaise(params.deliveryPaise ?? 0)}`
    : `${isTe ? "*డెలివరీ ఛార్జీలు:*" : "*Delivery Charges:*"} ${isTe ? "నిర్ధారించబడాలి" : "To be confirmed"}`;

  const locationLine = params.deliveryLocation?.pincode
    ? isTe
      ? `*డెలివరీ పిన్‌కోడ్:* ${params.deliveryLocation.pincode}${params.deliveryLocation.district && params.deliveryLocation.state ? ` (${params.deliveryLocation.district}, ${params.deliveryLocation.state})` : ""}`
      : `*Delivery Location:* ${params.deliveryLocation.pincode}${params.deliveryLocation.district && params.deliveryLocation.state ? ` (${params.deliveryLocation.district}, ${params.deliveryLocation.state})` : ""}`
    : null;

  if (isTe) {
    return [
      "🌿 *కొత్త ప్రకృతి ఫల ఆర్డర్*",
      "",
      `ఆర్డర్ ID: ${params.orderNumber}`,
      "",
      greeting,
      "",
      "*ఆర్డర్ వివరాలు:*",
      "",
      itemBlocks.join("\n\n"),
      "",
      ...(locationLine ? [locationLine] : []),
      `*మొత్తం వస్తువులు:* ${totalItems}`,
      `*ఉపమొత్తం:* ${formatRupeesFromPaise(params.subtotalPaise)}`,
      deliveryLine,
      "",
      closing,
    ].join("\n");
  }

  return [
    "🌿 *New Prakriti Phala Order*",
    "",
    `Order ID: ${params.orderNumber}`,
    "",
    greeting,
    "",
    "*Order Details:*",
    "",
    itemBlocks.join("\n\n"),
    "",
    ...(locationLine ? [locationLine] : []),
    `*Total Items:* ${totalItems}`,
    `*Subtotal:* ${formatRupeesFromPaise(params.subtotalPaise)}`,
    deliveryLine,
    "",
    closing,
  ].join("\n");
}

export function buildWhatsAppEnquiryMessage(locale: "en" | "te"): string {
  if (locale === "te") {
    return "నమస్కారం ప్రకృతి ఫల! మీ ఉత్పత్తుల గురించి ఒక చిన్న సందేహం ఉంది.";
  }
  return "Hello Prakriti Phala! I have an enquiry about your traditional Podulu & Palukulu products.";
}

export function buildWhatsAppClickToChatUrl(
  businessDigits: string,
  message: string
): string {
  const digits = normalizeWhatsAppNumber(businessDigits);
  if (!digits) {
    throw new Error("Invalid business WhatsApp number.");
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
