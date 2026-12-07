import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/ratelimit";
import {
  lookupDeliveryPincode,
  PincodeLookupUnavailableError,
} from "@/lib/shipping/pincode-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = await checkRateLimit(`pincode-lookup:${ip}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Too many PIN code lookups. Please wait a moment and try again.",
      },
      { status: 429 }
    );
  }

  const rawPincode = request.nextUrl.searchParams.get("pincode") ?? "";
  if (!rawPincode.trim()) {
    return NextResponse.json(
      {
        error: "Please enter a valid PIN code.",
        result: null,
      },
      { status: 400 }
    );
  }

  try {
    const result = await lookupDeliveryPincode(rawPincode);
    return NextResponse.json({ result });
  } catch (err: unknown) {
    if (err instanceof PincodeLookupUnavailableError) {
      return NextResponse.json(
        {
          error:
            "Unable to verify PIN code right now. Please try again in a moment.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error:
          "Unable to verify PIN code right now. Please try again in a moment.",
      },
      { status: 503 }
    );
  }
}
