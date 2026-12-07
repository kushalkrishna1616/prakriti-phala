const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseAllowlistedAdminEmails(
  rawEnv: string | undefined = process.env.ADMIN_EMAILS
): string[] {
  if (!rawEnv) return [];
  const parsed = rawEnv
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter((e) => EMAIL_PATTERN.test(e));
  return Array.from(new Set(parsed)).slice(0, 2);
}

export function isAllowlistedAdminEmail(
  email: string | null | undefined,
  rawEnv: string | undefined = process.env.ADMIN_EMAILS
): boolean {
  if (!email) return false;
  const allowlist = parseAllowlistedAdminEmails(rawEnv);
  if (allowlist.length === 0) return false;
  return allowlist.includes(email.trim().toLowerCase());
}

export interface AdminAccessEvaluation {
  authorized: boolean;
  reason?:
    | "unauthenticated"
    | "allowlist_unconfigured"
    | "email_not_allowlisted"
    | "email_unverified"
    | "role_insufficient";
}

export function evaluateAdminAccess(
  account: {
    email: string;
    emailVerified: Date | null;
    role: string;
  } | null,
  rawEnv: string | undefined = process.env.ADMIN_EMAILS
): AdminAccessEvaluation {
  if (!account) {
    return { authorized: false, reason: "unauthenticated" };
  }
  const allowlist = parseAllowlistedAdminEmails(rawEnv);
  if (allowlist.length === 0) {
    return { authorized: false, reason: "allowlist_unconfigured" };
  }
  if (!account.emailVerified) {
    return { authorized: false, reason: "email_unverified" };
  }
  if (!allowlist.includes(account.email.trim().toLowerCase())) {
    return { authorized: false, reason: "email_not_allowlisted" };
  }
  if (account.role !== "admin" && account.role !== "owner") {
    return { authorized: false, reason: "role_insufficient" };
  }
  return { authorized: true };
}
