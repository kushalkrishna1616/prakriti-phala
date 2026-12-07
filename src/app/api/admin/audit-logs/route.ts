import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { connectToDatabase } from "@/lib/db/mongoose";
import { AuditLogModel, UserModel } from "@/models/index";

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    const logs = await AuditLogModel.find()
      .sort({ at: -1 })
      .limit(100)
      .lean();

    const actorIds = Array.from(
      new Set(
        logs
          .map((l) => l.actorId)
          .filter((id): id is mongoose.Types.ObjectId => Boolean(id))
      )
    );

    const actors =
      actorIds.length > 0
        ? await UserModel.find({
            _id: mongoose.trusted({ $in: actorIds }),
          })
            .select("name email")
            .lean()
        : [];

    const actorMap = new Map(
      actors.map((a) => [
        String(a._id),
        { name: a.name ?? "", email: a.email ?? "" },
      ])
    );

    return NextResponse.json({
      logs: logs.map((l) => {
        const actor = l.actorId ? actorMap.get(String(l.actorId)) : undefined;
        return {
          id: String(l._id),
          actorEmail: actor?.email ?? "system",
          actorName: actor?.name ?? "System",
          action: l.action,
          entity: l.entity,
          entityId: l.entityId ?? null,
          before: l.before ?? null,
          after: l.after ?? null,
          ip: l.ip ?? null,
          at: l.at,
        };
      }),
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/audit-logs failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load audit logs." },
      { status: 500 }
    );
  }
}
