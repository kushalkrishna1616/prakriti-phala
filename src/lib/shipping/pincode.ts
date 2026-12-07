export type PincodeValidationStatus =
  | "serviceable"
  | "unsupported"
  | "invalid";

export interface PincodeLookupResult {
  pincode: string;
  validFormat: boolean;
  exists: boolean;
  serviceable: boolean;
  status: PincodeValidationStatus;
  district: string | null;
  state: string | null;
  messageEn: string;
  messageTe: string;
}

const SUPPORTED_STATE_NORMALIZED = new Map<
  string,
  { en: string; te: string }
>([
  ["KARNATAKA", { en: "Karnataka", te: "కర్ణాటక" }],
  ["TAMIL NADU", { en: "Tamil Nadu", te: "తమిళనాడు" }],
  ["TAMILNADU", { en: "Tamil Nadu", te: "తమిళనాడు" }],
  ["ANDHRA PRADESH", { en: "Andhra Pradesh", te: "ఆంధ్రప్రదేశ్" }],
]);

export function sanitizePincodeInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 6);
}

export function isValidIndianPincodeFormat(pincode: string): boolean {
  return /^[1-9]\d{5}$/.test(pincode);
}

export function normalizeStateDisplay(rawState: string): {
  normalized: string;
  displayEn: string;
  displayTe: string | null;
  supported: boolean;
} {
  const cleaned = rawState.trim().replace(/\s+/g, " ");
  const upper = cleaned.toUpperCase();
  const matched = SUPPORTED_STATE_NORMALIZED.get(upper);
  if (matched) {
    return {
      normalized: matched.en.toUpperCase(),
      displayEn: matched.en,
      displayTe: matched.te,
      supported: true,
    };
  }
  return {
    normalized: upper,
    displayEn: cleaned,
    displayTe: null,
    supported: false,
  };
}

export function buildPincodeResultFromDirectory(params: {
  pincode: string;
  district: string;
  state: string;
}): PincodeLookupResult {
  const stateInfo = normalizeStateDisplay(params.state);
  const district = params.district.trim();
  const stateDisplay = stateInfo.displayEn;

  if (stateInfo.supported) {
    return {
      pincode: params.pincode,
      validFormat: true,
      exists: true,
      serviceable: true,
      status: "serviceable",
      district,
      state: stateDisplay,
      messageEn: `Delivery available in ${district}, ${stateDisplay}.`,
      messageTe: `${district}, ${stateInfo.displayTe ?? stateDisplay} లో డెలివరీ అందుబాటులో ఉంది.`,
    };
  }

  return {
    pincode: params.pincode,
    validFormat: true,
    exists: true,
    serviceable: false,
    status: "unsupported",
    district,
    state: stateDisplay,
    messageEn:
      "Sorry! We currently deliver only to Karnataka, Tamil Nadu and Andhra Pradesh.",
    messageTe:
      "క్షమించండి! ప్రస్తుతం మేము కర్ణాటక, తమిళనాడు మరియు ఆంధ్రప్రదేశ్ రాష్ట్రాలకు మాత్రమే డెలివరీ చేస్తున్నాము.",
  };
}

export function buildInvalidPincodeResult(rawPincode: string): PincodeLookupResult {
  return {
    pincode: sanitizePincodeInput(rawPincode),
    validFormat: isValidIndianPincodeFormat(sanitizePincodeInput(rawPincode)),
    exists: false,
    serviceable: false,
    status: "invalid",
    district: null,
    state: null,
    messageEn: "Please enter a valid PIN code.",
    messageTe: "దయచేసి సరైన పిన్‌కోడ్ నమోదు చేయండి.",
  };
}
