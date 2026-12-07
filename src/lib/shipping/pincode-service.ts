import { connectToDatabase } from "../db/mongoose.ts";
import { PincodeModel } from "../../models/index.ts";
import {
  buildInvalidPincodeResult,
  buildPincodeResultFromDirectory,
  isValidIndianPincodeFormat,
  normalizeStateDisplay,
  sanitizePincodeInput,
  type PincodeLookupResult,
} from "./pincode.ts";

export class PincodeLookupUnavailableError extends Error {
  constructor(message = "PIN code lookup service is temporarily unavailable. Please try again.") {
    super(message);
    this.name = "PincodeLookupUnavailableError";
  }
}

function toDisplayCase(raw: string): string {
  const lowerWords = new Set(["and", "of", "the", "in"]);
  return raw
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .split(" ")
    .map((word, index) =>
      index > 0 && lowerWords.has(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}

interface PostalPincodeApiResponse {
  Status?: string;
  PostOffice?: Array<{
    District?: string;
    State?: string;
  }> | null;
}

async function queryExternalPostalDirectory(
  pincode: string
): Promise<{ district: string; state: string } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new PincodeLookupUnavailableError();
    }

    const payload = (await res.json()) as PostalPincodeApiResponse[];
    const first = Array.isArray(payload) ? payload[0] : null;
    if (!first) {
      throw new PincodeLookupUnavailableError();
    }

    if (first.Status === "Error" || !Array.isArray(first.PostOffice) || first.PostOffice.length === 0) {
      return null;
    }

    const office = first.PostOffice[0];
    if (!office?.District || !office?.State) {
      return null;
    }

    return {
      district: toDisplayCase(office.District),
      state: toDisplayCase(office.State),
    };
  } catch (err: unknown) {
    if (err instanceof PincodeLookupUnavailableError) throw err;
    throw new PincodeLookupUnavailableError();
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Validates an Indian 6-digit PIN code against the indexed India Post
 * directory in MongoDB (`pincodes` collection), falling back to the live
 * India Post API if an unlisted PIN is queried and caching valid entries.
 */
export async function lookupDeliveryPincode(
  rawInput: string
): Promise<PincodeLookupResult> {
  const pincode = sanitizePincodeInput(rawInput);

  // Strict 6-digit Indian PIN format (never starts with 0)
  if (!isValidIndianPincodeFormat(pincode) || rawInput.trim() !== pincode) {
    return buildInvalidPincodeResult(rawInput);
  }

  try {
    await connectToDatabase();
  } catch {
    throw new PincodeLookupUnavailableError();
  }

  let existing: { district: string; state: string } | null = null;
  try {
    existing = await PincodeModel.findOne({ pincode })
      .select("district state")
      .lean();
  } catch {
    throw new PincodeLookupUnavailableError();
  }

  if (existing) {
    return buildPincodeResultFromDirectory({
      pincode,
      district: existing.district,
      state: existing.state,
    });
  }

  // Not found in local indexed directory — verify against live India Post API
  const remote = await queryExternalPostalDirectory(pincode);
  if (!remote) {
    return buildInvalidPincodeResult(pincode);
  }

  const stateInfo = normalizeStateDisplay(remote.state);
  try {
    await PincodeModel.findOneAndUpdate(
      { pincode },
      {
        $set: {
          district: remote.district,
          state: stateInfo.displayEn,
          stateNormalized: stateInfo.normalized,
          deliveryOffice: true,
          source: "india_post_api",
        },
      },
      { upsert: true }
    );
  } catch {
    // Non-fatal if cache upsert fails; return validated lookup result
  }

  return buildPincodeResultFromDirectory({
    pincode,
    district: remote.district,
    state: stateInfo.displayEn,
  });
}
