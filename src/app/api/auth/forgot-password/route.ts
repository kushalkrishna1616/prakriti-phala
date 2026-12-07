import { NextRequest, NextResponse } from "next/server";
import { generateOpaqueToken } from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  isEmailServiceConfigured,
  sendPasswordResetEmail,
} from "@/lib/email/mailer";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/ratelimit";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { AuthTokenModel, UserModel } from "@/models/index";

const RESET_TTL_MS = 30 * 60 * 1000;

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const ipLimit = await checkRateLimit(`rl:forgot:ip:${ip}`, 5, 300);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a few minutes." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid email address." },
        { status: 400 }
      );
    }

    const emailConfigured = isEmailServiceConfigured();
    if (!emailConfigured) {
      // Honest response: never simulate password recovery when SMTP is unconfigured
      return NextResponse.json(
        {
          emailConfigured: false,
          sent: false,
          error:
            "Transactional email is not configured yet. Configure SMTP settings in .env.local to enable password reset emails.",
        },
        { status: 503 }
      );
    }

    const { email, locale } = parsed.data;
    const emailLimit = await checkRateLimit(`rl:forgot:email:${email}`, 3, 300);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { emailConfigured: true, sent: true },
        { status: 200 }
      );
    }

    await connectToDatabase();
    const user = await UserModel.findOne({ email }).select("_id name email").lean();

    if (user) {
      // Invalidate any prior unused reset tokens for this user
      await AuthTokenModel.updateMany(
        { userId: user._id, type: "password_reset", usedAt: null },
        { $set: { usedAt: new Date() } }
      );

      const { rawToken, tokenHash } = generateOpaqueToken();
      await AuthTokenModel.create({
        userId: user._id,
        type: "password_reset",
        tokenHash,
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
      });

      await sendPasswordResetEmail({
        to: user.email,
        name: user.name || "Customer",
        rawToken,
        locale,
      });
    }

    // Generic response prevents email enumeration
    return NextResponse.json({ emailConfigured: true, sent: true });
  } catch (err: unknown) {
    console.error(
      "POST /api/auth/forgot-password failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to process password reset request." },
      { status: 500 }
    );
  }
}
