import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/rbac";
import { createOrReuseWhatsAppOrder } from "@/lib/orders/whatsapp-order-service";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/ratelimit";
import { whatsappOrderCreateSchema } from "@/lib/validation/orders";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const ipLimit = await checkRateLimit(`rl:wa-order:ip:${ip}`, 10, 60);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many WhatsApp order requests. Please wait a minute before retrying." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = whatsappOrderCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid order request." },
        { status: 400 }
      );
    }

    const currentUser = await getCurrentUser().catch(() => null);
    if (currentUser) {
      const userLimit = await checkRateLimit(`rl:wa-order:user:${currentUser.id}`, 10, 60);
      if (!userLimit.allowed) {
        return NextResponse.json(
          { error: "Too many order attempts. Please wait a minute." },
          { status: 429 }
        );
      }
    }

    const result = await createOrReuseWhatsAppOrder({
      lines: parsed.data.lines,
      pincode: parsed.data.pincode,
      locale: parsed.data.locale,
      userId: currentUser?.id ?? null,
      guestClientKey: currentUser ? null : parsed.data.guestClientKey ?? null,
      idempotencyKey: parsed.data.idempotencyKey,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        reused: result.reused,
        order: result.order,
      },
      { status: result.reused ? 200 : 201 }
    );
  } catch (err: unknown) {
    console.error(
      "POST /api/orders/whatsapp failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to prepare WhatsApp order right now." },
      { status: 500 }
    );
  }
}
