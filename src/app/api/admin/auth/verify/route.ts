import { NextRequest, NextResponse } from "next/server";
import { isAllowlistedAdminEmail } from "@/lib/auth/admin";
import { verifyPassword } from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/ratelimit";
import { loginSchema } from "@/lib/validation/auth";
import { UserModel } from "@/models/index";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const ipLimit = await checkRateLimit(`rl:admin-login:ip:${ip}`, 5, 300);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many admin login attempts. Wait 5 minutes before retrying." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid email address and password." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const emailLimit = await checkRateLimit(`rl:admin-login:email:${email}`, 5, 300);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts for this account. Wait 5 minutes before retrying." },
        {
          status: 429,
          headers: { "Retry-After": String(emailLimit.retryAfterSeconds) },
        }
      );
    }

    if (!isAllowlistedAdminEmail(email)) {
      return NextResponse.json(
        { error: "Access denied. Only verified allowlisted administrators may sign in." },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const user = await UserModel.findOne({ email })
      .select("+passwordHash")
      .exec();

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "Invalid credentials or administrator password not configured via CLI." },
        { status: 401 }
      );
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      return NextResponse.json(
        { error: "Admin account temporarily locked due to failed attempts." },
        { status: 423 }
      );
    }

    if (!user.emailVerified) {
      return NextResponse.json(
        { error: "Admin email ownership is unverified. Verified email is mandatory." },
        { status: 403 }
      );
    }

    if (user.role !== "admin" && user.role !== "owner") {
      return NextResponse.json(
        { error: "Access denied. Customer accounts cannot access the admin portal." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(user.passwordHash, password);
    if (!valid) {
      const nextFailed = (user.failedLoginAttempts ?? 0) + 1;
      await UserModel.updateOne(
        { _id: user._id },
        {
          $set:
            nextFailed >= 5
              ? {
                  failedLoginAttempts: nextFailed,
                  lockedUntil: new Date(Date.now() + 15 * 60 * 1000),
                }
              : { failedLoginAttempts: nextFailed },
        }
      );
      return NextResponse.json(
        { error: "Invalid administrator email or password." },
        { status: 401 }
      );
    }

    return NextResponse.json({ authorized: true });
  } catch (err: unknown) {
    console.error(
      "POST /api/admin/auth/verify failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to verify administrator sign-in." },
      { status: 500 }
    );
  }
}
