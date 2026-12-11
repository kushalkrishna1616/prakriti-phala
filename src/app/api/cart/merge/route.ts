import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import {
  getUserValidatedCart,
  saveUserValidatedCart,
} from "@/lib/catalog/cart-service";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { cartMergeSchema } from "@/lib/validation/auth";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const limit = await checkRateLimit(`rl:cart:${authResult.user.id}`, 60, 60);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = cartMergeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid merge payload." },
        { status: 400 }
      );
    }

    const current = await getUserValidatedCart(authResult.user.id);
    if (parsed.data.lines.length === 0) {
      return NextResponse.json(current);
    }

    const merged = await saveUserValidatedCart(authResult.user.id, [
      ...current.lines,
      ...parsed.data.lines,
    ]);
    return NextResponse.json(merged);
  } catch (err: unknown) {
    console.error(
      "POST /api/cart/merge failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to merge guest cart." },
      { status: 500 }
    );
  }
}
