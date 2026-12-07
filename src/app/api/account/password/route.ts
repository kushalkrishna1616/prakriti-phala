import { NextRequest, NextResponse } from "next/server";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireAuth } from "@/lib/auth/rbac";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { changePasswordSchema } from "@/lib/validation/auth";
import { UserModel } from "@/models/index";

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const limit = await checkRateLimit(`rl:chg-pw:${authResult.user.id}`, 5, 300);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid password update." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const userDoc = await UserModel.findById(authResult.user.id)
      .select("+passwordHash")
      .exec();

    if (!userDoc) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (userDoc.passwordHash) {
      if (!parsed.data.currentPassword) {
        return NextResponse.json(
          { error: "Current password is required." },
          { status: 400 }
        );
      }
      const valid = await verifyPassword(
        userDoc.passwordHash,
        parsed.data.currentPassword
      );
      if (!valid) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await UserModel.updateOne(
      { _id: userDoc._id },
      {
        $set: { passwordHash: newHash },
        $addToSet: { authProviders: "credentials" },
      }
    );

    return NextResponse.json({ updated: true });
  } catch (err: unknown) {
    console.error(
      "PATCH /api/account/password failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update password." },
      { status: 500 }
    );
  }
}
