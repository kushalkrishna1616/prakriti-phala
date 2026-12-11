import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { AccountDashboard } from "@/components/account/AccountDashboard";
import { getCurrentUser } from "@/lib/auth/rbac";
import { isEmailServiceConfigured } from "@/lib/email/mailer";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const lang = locale === "te" ? "te" : "en";
  return buildLocalizedMetadata({
    locale: lang,
    pathname: "/account",
    title: lang === "te" ? "నా ఖాతా | ప్రకృతి ఫల" : "My Account | Prakriti Phala",
    description: "Manage your profile, saved addresses, and order history.",
    noindex: true,
  });
}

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
