import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { addressSchema, objectIdStringSchema } from "@/lib/validation/auth";
import { UserModel } from "@/models/index";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ addressId: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const limit = await checkRateLimit(`rl:account:${authResult.user.id}`, 30, 60);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  const { addressId } = await context.params;
  if (!objectIdStringSchema.safeParse(addressId).success) {
    return NextResponse.json({ error: "Invalid address ID." }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = addressSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid address update." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const userDoc = await UserModel.findById(authResult.user.id);
    if (!userDoc) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const target = userDoc.addresses.find((a) => String(a._id) === addressId);
    if (!target) {
      return NextResponse.json({ error: "Address not found." }, { status: 404 });
    }

    if (parsed.data.isDefault) {
      for (const addr of userDoc.addresses) {
        addr.isDefault = false;
      }
      target.isDefault = true;
    }

    if (parsed.data.label !== undefined) target.label = parsed.data.label;
    if (parsed.data.name !== undefined) target.name = parsed.data.name;
    if (parsed.data.phone !== undefined) target.phone = parsed.data.phone;
    if (parsed.data.line1 !== undefined) target.line1 = parsed.data.line1;
    if (parsed.data.line2 !== undefined) target.line2 = parsed.data.line2;
    if (parsed.data.city !== undefined) target.city = parsed.data.city;
    if (parsed.data.state !== undefined) target.state = parsed.data.state;
    if (parsed.data.pincode !== undefined) target.pincode = parsed.data.pincode;

    await userDoc.save();
    const refreshed = await requireAuth();
    return NextResponse.json({ addresses: refreshed.user?.addresses ?? [] });
  } catch (err: unknown) {
    console.error(
      "PATCH /api/account/addresses/[addressId] failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update address." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ addressId: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const limit = await checkRateLimit(`rl:account:${authResult.user.id}`, 30, 60);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  const { addressId } = await context.params;
  if (!objectIdStringSchema.safeParse(addressId).success) {
    return NextResponse.json({ error: "Invalid address ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const userDoc = await UserModel.findById(authResult.user.id);
    if (!userDoc) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const idx = userDoc.addresses.findIndex((a) => String(a._id) === addressId);
    if (idx === -1) {
      return NextResponse.json({ error: "Address not found." }, { status: 404 });
    }

    const wasDefault = userDoc.addresses[idx]?.isDefault;
    userDoc.addresses.splice(idx, 1);

    if (wasDefault && userDoc.addresses.length > 0 && userDoc.addresses[0]) {
      userDoc.addresses[0].isDefault = true;
    }

    await userDoc.save();
    const refreshed = await requireAuth();
    return NextResponse.json({ addresses: refreshed.user?.addresses ?? [] });
  } catch (err: unknown) {
    console.error(
      "DELETE /api/account/addresses/[addressId] failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to delete address." },
      { status: 500 }
    );
  }
}
