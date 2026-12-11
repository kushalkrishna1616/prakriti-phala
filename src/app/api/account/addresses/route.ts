import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { addressSchema } from "@/lib/validation/auth";
import { UserModel } from "@/models/index";

export async function GET() {
  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;
  return NextResponse.json({ addresses: authResult.user.addresses });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const limit = await checkRateLimit(`rl:account:${authResult.user.id}`, 30, 60);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid address." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const userDoc = await UserModel.findById(authResult.user.id);
    if (!userDoc) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (userDoc.addresses.length >= 10) {
      return NextResponse.json(
        { error: "Maximum of 10 saved addresses reached." },
        { status: 400 }
      );
    }

    const shouldBeDefault =
      parsed.data.isDefault || userDoc.addresses.length === 0;

    if (shouldBeDefault) {
      for (const addr of userDoc.addresses) {
        addr.isDefault = false;
      }
    }

    userDoc.addresses.push({
      _id: new mongoose.Types.ObjectId(),
      label: parsed.data.label,
      name: parsed.data.name,
      phone: parsed.data.phone,
      line1: parsed.data.line1,
      line2: parsed.data.line2,
      city: parsed.data.city,
      state: parsed.data.state,
      pincode: parsed.data.pincode,
      isDefault: shouldBeDefault,
    });

    await userDoc.save();
    const refreshed = await requireAuth();
    return NextResponse.json(
      { addresses: refreshed.user?.addresses ?? [] },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error(
      "POST /api/account/addresses failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to save address." },
      { status: 500 }
    );
  }
}
