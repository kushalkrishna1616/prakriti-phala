import { NextRequest, NextResponse } from "next/server";
import {
  evaluateAdminAccess,
  isAllowlistedAdminEmail,
  parseAllowlistedAdminEmails,
  type AdminAccessEvaluation,
} from "./admin-allowlist.ts";
import { getCurrentUser, type AuthenticatedAccount } from "./rbac.ts";
import { connectToDatabase } from "../db/mongoose.ts";
import { getClientIp } from "../security/ratelimit.ts";
import { AuditLogModel } from "../../models/index.ts";

export {
  evaluateAdminAccess,
  isAllowlistedAdminEmail,
  parseAllowlistedAdminEmails,
  type AdminAccessEvaluation,
};

export async function getCurrentAdmin(): Promise<AuthenticatedAccount | null> {
  const user = await getCurrentUser();
  const check = evaluateAdminAccess(user);
  return check.authorized ? user : null;
}

export async function requireAdmin(): Promise<
  | { admin: AuthenticatedAccount; errorResponse?: never }
  | { admin?: never; errorResponse: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Admin authentication required." },
        { status: 401 }
      ),
    };
  }

  const evaluation = evaluateAdminAccess(user);
  if (!evaluation.authorized) {
    return {
      errorResponse: NextResponse.json(
        {
          error:
            "Access denied. Only verified allowlisted administrators are permitted.",
        },
        { status: 403 }
      ),
    };
  }

  return { admin: user };
}

export async function recordAdminAudit(params: {
  actorId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  request?: NextRequest;
}): Promise<void> {
  try {
    await connectToDatabase();
    await AuditLogModel.create({
      actorId: params.actorId,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId ?? null,
      before: params.before ?? null,
      after: params.after ?? null,
      ip: params.request ? getClientIp(params.request) : null,
      at: new Date(),
    });
  } catch (err: unknown) {
    console.error(
      "Audit log write failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
  }
}
