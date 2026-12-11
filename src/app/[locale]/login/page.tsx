import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/auth/LoginForm";
import { isGoogleAuthConfigured } from "@/lib/auth/config";
import { getCurrentUser } from "@/lib/auth/rbac";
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
    pathname: "/login",
    title: lang === "te" ? "లాగిన్ | ప్రకృతి ఫల" : "Sign In | Prakriti Phala",
    description: "Sign in to your Prakriti Phala account.",
    noindex: true,
  });
}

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
