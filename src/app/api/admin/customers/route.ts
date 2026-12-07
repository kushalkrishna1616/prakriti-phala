import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { connectToDatabase } from "@/lib/db/mongoose";
import { sanitizeSearchQuery } from "@/lib/validation/catalog";
import { UserModel } from "@/models/index";

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const q = sanitizeSearchQuery(searchParams.get("q") ?? "");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = { role: "customer" };
    if (q) {
      const pattern = new RegExp(q, "i");
      filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
    }

    // Never select passwordHash or secrets
    const customers = await UserModel.find(filter)
      .select("name email phone role emailVerified authProviders addresses createdAt")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      customers: customers.map((c) => ({
        id: String(c._id),
        name: c.name || "—",
        email: c.email,
        phone: c.phone ?? null,
        emailVerified: Boolean(c.emailVerified),
        authProviders: Array.isArray(c.authProviders) ? c.authProviders : [],
        addressCount: Array.isArray(c.addresses) ? c.addresses.length : 0,
        createdAt: c.createdAt,
      })),
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/customers failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load customers." },
      { status: 500 }
    );
  }
}
