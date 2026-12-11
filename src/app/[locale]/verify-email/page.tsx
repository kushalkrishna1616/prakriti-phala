import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { VerifyEmailView } from "@/components/auth/VerifyEmailView";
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
    pathname: "/verify-email",
    title: "Verify Email | Prakriti Phala",
    description: "Confirm your Prakriti Phala account email.",
    noindex: true,
  });
}

export default async function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  const { token = "" } = await searchParams;
  setRequestLocale(locale);

  return <VerifyEmailView token={token} />;
}
