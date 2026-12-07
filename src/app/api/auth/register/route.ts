import { NextRequest, NextResponse } from "next/server";
import {
  generateOpaqueToken,
  hashPassword,
} from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/db/mongoose";
import { sendVerificationEmail } from "@/lib/email/mailer";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/ratelimit";
import { registerSchema } from "@/lib/validation/auth";
import { AuthTokenModel, UserModel } from "@/models/index";

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit(`rl:register:ip:${ip}`, 5, 60);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration input." },
        { status: 400 }
      );
    }

    const { name, email, password, phone, locale } = parsed.data;
    await connectToDatabase();

    const existing = await UserModel.findOne({ email }).select("_id").lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const createdUser = await UserModel.create({
      email,
      passwordHash,
      name,
      phone: phone || null,
      role: "customer", // Enforced server-side: never accept role from client
      authProviders: ["credentials"],
      emailVerified: null,
    });

    const { rawToken, tokenHash } = generateOpaqueToken();
    await AuthTokenModel.create({
      userId: createdUser._id,
      type: "email_verification",
      tokenHash,
      expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
    });

    const emailResult = await sendVerificationEmail({
      to: createdUser.email,
      name: createdUser.name,
      rawToken,
      locale,
    });

    return NextResponse.json(
      {
        created: true,
        emailConfigured: emailResult.configured,
        verificationSent: emailResult.sent,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error(
      "POST /api/auth/register failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
