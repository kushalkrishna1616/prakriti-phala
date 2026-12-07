import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { hashOpaqueToken, hashPassword } from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/ratelimit";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { AuthTokenModel, UserModel } from "@/models/index";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit(`rl:reset:ip:${ip}`, 5, 300);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reset request." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const now = new Date();
    const tokenHash = hashOpaqueToken(parsed.data.token);

    // Atomic single-use token consumption
    const tokenDoc = await AuthTokenModel.findOneAndUpdate(
      {
        tokenHash,
        type: "password_reset",
        usedAt: null,
        expiresAt: mongoose.trusted({ $gt: now }),
      },
      { $set: { usedAt: now } },
      { returnDocument: "after" }
    );

    if (!tokenDoc) {
      return NextResponse.json(
        { error: "This reset link is invalid, expired, or has already been used." },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(parsed.data.password);
    await UserModel.updateOne(
      { _id: tokenDoc.userId },
      {
        $set: {
          passwordHash: newHash,
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
        $addToSet: { authProviders: "credentials" },
      }
    );

    return NextResponse.json({ reset: true });
  } catch (err: unknown) {
    console.error(
      "POST /api/auth/reset-password failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to reset password." },
      { status: 500 }
    );
  }
}
