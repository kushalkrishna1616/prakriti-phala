import { NextRequest, NextResponse } from "next/server";
import { generateOpaqueToken } from "@/lib/auth/password";
import { requireAuth } from "@/lib/auth/rbac";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  isEmailServiceConfigured,
  sendVerificationEmail,
} from "@/lib/email/mailer";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { AuthTokenModel } from "@/models/index";

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;
  const user = authResult.user;

  if (user.emailVerified) {
    return NextResponse.json({ alreadyVerified: true });
  }

  if (!isEmailServiceConfigured()) {
    return NextResponse.json(
      {
        emailConfigured: false,
        sent: false,
        error:
          "Transactional email is not configured yet. Configure SMTP settings in .env.local to send verification emails.",
      },
      { status: 503 }
    );
  }

  const limit = await checkRateLimit(`rl:resend-verify:${user.id}`, 3, 300);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Please wait a few minutes before requesting another email." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    await connectToDatabase();
    await AuthTokenModel.updateMany(
      { userId: user.id, type: "email_verification", usedAt: null },
      { $set: { usedAt: new Date() } }
    );

    const { rawToken, tokenHash } = generateOpaqueToken();
    await AuthTokenModel.create({
      userId: user.id,
      type: "email_verification",
      tokenHash,
      expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
    });

    const body = (await request.json().catch(() => ({}))) as {
      locale?: "en" | "te";
    };

    const result = await sendVerificationEmail({
      to: user.email,
      name: user.name || "Customer",
      rawToken,
      locale: body.locale,
    });

    return NextResponse.json({
      emailConfigured: result.configured,
      sent: result.sent,
    });
  } catch (err: unknown) {
    console.error(
      "POST /api/auth/resend-verification failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to send verification email." },
      { status: 500 }
    );
  }
}
