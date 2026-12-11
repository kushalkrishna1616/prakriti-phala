import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { updateProfileSchema } from "@/lib/validation/auth";
import { UserModel } from "@/models/index";

export async function GET() {
  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;
  return NextResponse.json({ user: authResult.user });
}

export async function PATCH(request: NextRequest) {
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
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    await UserModel.updateOne(
      { _id: authResult.user.id },
      {
        $set: {
          name: parsed.data.name,
          phone: parsed.data.phone || null,
        },
      }
    );

    const refreshed = await requireAuth();
    return NextResponse.json({ user: refreshed.user ?? authResult.user });
  } catch (err: unknown) {
    console.error(
      "PATCH /api/account/profile failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 500 }
    );
  }
}
