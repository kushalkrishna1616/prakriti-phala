import { setRequestLocale } from "next-intl/server";
import { VerifyEmailView } from "@/components/auth/VerifyEmailView";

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
