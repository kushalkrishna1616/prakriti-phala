import { redirect } from "next/navigation";
import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";
import { getCurrentAdmin } from "@/lib/auth/admin";
import { isCloudinaryConfigured } from "@/lib/media/cloudinary";

export default async function AdminDashboardPage() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  return (
    <AdminDashboardShell
      admin={admin}
      cloudinaryConfigured={isCloudinaryConfigured()}
    />
  );
}
