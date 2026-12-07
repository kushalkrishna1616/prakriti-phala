import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/auth/LoginForm";
import { isGoogleAuthConfigured } from "@/lib/auth/config";
import { getCurrentUser } from "@/lib/auth/rbac";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  const { next } = await searchParams;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (user) {
    redirect(`/${locale}/account`);
  }

  return (
    <LoginForm
      googleEnabled={isGoogleAuthConfigured()}
      nextPath={next}
    />
  );
}
