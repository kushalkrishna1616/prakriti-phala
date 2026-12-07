import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { AccountDashboard } from "@/components/account/AccountDashboard";
import { getCurrentUser } from "@/lib/auth/rbac";
import { isEmailServiceConfigured } from "@/lib/email/mailer";

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) {
    redirect(`/${locale}/login?next=/account`);
  }

  return (
    <AccountDashboard
      initialAccount={user}
      emailConfigured={isEmailServiceConfigured()}
    />
  );
}
