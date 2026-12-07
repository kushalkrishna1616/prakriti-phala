import { redirect } from "next/navigation";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import {
  evaluateAdminAccess,
  getCurrentAdmin,
  parseAllowlistedAdminEmails,
} from "@/lib/auth/admin";
import { isGoogleAuthConfigured } from "@/lib/auth/config";
import { getCurrentUser } from "@/lib/auth/rbac";

export default async function AdminLoginPage() {
  const activeAdmin = await getCurrentAdmin();
  if (activeAdmin) {
    redirect("/admin");
  }

  const currentUser = await getCurrentUser().catch(() => null);
  let unauthorizedReason: string | null = null;
  if (currentUser) {
    const check = evaluateAdminAccess(currentUser);
    if (!check.authorized) {
      unauthorizedReason =
        check.reason === "email_unverified"
          ? "Your signed-in email is unverified. Admin access requires verified email ownership."
          : "Access denied. Your signed-in account is not an authorized Prakriti Phala administrator.";
    }
  }

  return (
    <AdminLoginClient
      googleEnabled={isGoogleAuthConfigured()}
      allowlistConfigured={parseAllowlistedAdminEmails().length > 0}
      unauthorizedReason={unauthorizedReason}
    />
  );
}
