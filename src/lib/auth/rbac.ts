import { NextResponse } from "next/server";
import { auth, type UserRole } from "./config.ts";
import { connectToDatabase } from "../db/mongoose.ts";
import { UserModel } from "../../models/index.ts";

export interface AuthenticatedAccount {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  emailVerified: Date | null;
  hasPassword: boolean;
  authProviders: string[];
  addresses: Array<{
    id: string;
    label: string;
    name: string;
    phone: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  }>;
  createdAt: string;
}

const ROLE_LEVEL: Record<UserRole, number> = {
  customer: 1,
  staff: 2,
  admin: 3,
  owner: 4,
};

export function hasRoleAtLeast(
  userRole: UserRole,
  minimumRole: UserRole
): boolean {
  return (ROLE_LEVEL[userRole] ?? 0) >= (ROLE_LEVEL[minimumRole] ?? 99);
}

/**
 * Resolves the active session user from MongoDB (never trusts stale client
 * claims and never returns passwordHash).
 */
export async function getCurrentUser(): Promise<AuthenticatedAccount | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  await connectToDatabase();
  const doc = await UserModel.findById(userId)
    .select("+passwordHash")
    .lean();

  if (!doc) return null;

  return {
    id: String(doc._id),
    email: doc.email,
    name: doc.name ?? "",
    phone: doc.phone ?? null,
    role: doc.role as UserRole,
    emailVerified: doc.emailVerified ?? null,
    hasPassword: Boolean(doc.passwordHash),
    authProviders: Array.isArray(doc.authProviders) ? doc.authProviders : [],
    addresses: Array.isArray(doc.addresses)
      ? doc.addresses.map((addr) => ({
          id: String(addr._id),
          label: addr.label ?? "Home",
          name: addr.name,
          phone: addr.phone,
          line1: addr.line1,
          line2: addr.line2 ?? "",
          city: addr.city,
          state: addr.state,
          pincode: addr.pincode,
          isDefault: Boolean(addr.isDefault),
        }))
      : [],
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : "",
  };
}

export async function requireAuth(): Promise<
  | { user: AuthenticatedAccount; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

/**
 * Reusable server-side RBAC guard (deny by default).
 */
export async function requireRole(
  allowedRoles: UserRole[]
): Promise<
  | { user: AuthenticatedAccount; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse }
> {
  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult;

  if (!allowedRoles.includes(authResult.user.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Forbidden: insufficient role permissions." },
        { status: 403 }
      ),
    };
  }

  return { user: authResult.user };
}

/**
 * Object-level ownership verification preventing cross-customer access.
 */
export function assertOwnership(
  resourceOwnerId: string,
  currentUser: Pick<AuthenticatedAccount, "id" | "role">
): boolean {
  if (resourceOwnerId === currentUser.id) return true;
  return currentUser.role === "admin" || currentUser.role === "owner";
}
