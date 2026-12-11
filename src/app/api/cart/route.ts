import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import {
  getUserValidatedCart,
  saveUserValidatedCart,
} from "@/lib/catalog/cart-service";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { cartAddSchema, cartPatchSchema } from "@/lib/validation/auth";

export async function GET() {
  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const limit = await checkRateLimit(`rl:cart:${authResult.user.id}`, 60, 60);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  try {
    const state = await getUserValidatedCart(authResult.user.id);
    return NextResponse.json(state);
  } catch (err: unknown) {
    console.error(
      "GET /api/cart failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load your cart." },
      { status: 500 }
    );
  }
}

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
    const parsed = cartAddSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid cart item." },
        { status: 400 }
      );
    }

    const current = await getUserValidatedCart(authResult.user.id);
    const updated = await saveUserValidatedCart(authResult.user.id, [
      ...current.lines,
      parsed.data,
    ]);

    return NextResponse.json(updated);
  } catch (err: unknown) {
    console.error(
      "POST /api/cart failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update cart." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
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
    const parsed = cartPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid cart update." },
        { status: 400 }
      );
    }

    const { productId, variantId, quantity, newVariantId } = parsed.data;
    const current = await getUserValidatedCart(authResult.user.id);

    const nextLines = current.lines
      .map((line) => {
        if (line.productId !== productId || line.variantId !== variantId) {
          return line;
        }
        const targetQty = typeof quantity === "number" ? quantity : line.quantity;
        if (targetQty <= 0) return null;
        return {
          productId,
          variantId: newVariantId ?? variantId,
          quantity: targetQty,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const updated = await saveUserValidatedCart(authResult.user.id, nextLines);
    return NextResponse.json(updated);
  } catch (err: unknown) {
    console.error(
      "PATCH /api/cart failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update cart." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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
    const productId = request.nextUrl.searchParams.get("productId");
    const variantId = request.nextUrl.searchParams.get("variantId");

    if (!productId || !variantId) {
      const cleared = await saveUserValidatedCart(authResult.user.id, []);
      return NextResponse.json(cleared);
    }

    const current = await getUserValidatedCart(authResult.user.id);
    const filtered = current.lines.filter(
      (l) => !(l.productId === productId && l.variantId === variantId)
    );
    const updated = await saveUserValidatedCart(authResult.user.id, filtered);
    return NextResponse.json(updated);
  } catch (err: unknown) {
    console.error(
      "DELETE /api/cart failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to clear cart." },
      { status: 500 }
    );
  }
}
