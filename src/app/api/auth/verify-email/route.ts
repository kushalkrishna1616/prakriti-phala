import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { hashOpaqueToken } from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/ratelimit";
import { verifyEmailSchema } from "@/lib/validation/auth";
import { AuthTokenModel, UserModel } from "@/models/index";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit(`rl:verify-email:ip:${ip}`, 10, 300);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = verifyEmailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid verification token." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const now = new Date();
    const tokenHash = hashOpaqueToken(parsed.data.token);

    const tokenDoc = await AuthTokenModel.findOneAndUpdate(
      {
        tokenHash,
        type: "email_verification",
        usedAt: null,
        expiresAt: mongoose.trusted({ $gt: now }),
      },
      { $set: { usedAt: now } },
      { returnDocument: "after" }
    );

    if (!tokenDoc) {
      return NextResponse.json(
        { error: "This verification link is invalid, expired, or already used." },
        { status: 400 }
      );
    }

    await UserModel.updateOne(
      { _id: tokenDoc.userId },
      { $set: { emailVerified: now } }
    );

    return NextResponse.json({ verified: true });
  } catch (err: unknown) {
    console.error(
      "POST /api/auth/verify-email failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to verify email." },
      { status: 500 }
    );
  }
}
