"use client";

import * as React from "react";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/lib/i18n/navigation";

interface LoginFormProps {
  googleEnabled: boolean;
  nextPath?: string;
}

function sanitizeNextPath(raw: string | undefined, locale: string): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    return raw.startsWith(`/${locale}/`) || raw === `/${locale}`
      ? raw
      : `/${locale}${raw}`;
  }
  return `/${locale}/account`;
}

export function LoginForm({ googleEnabled, nextPath }: LoginFormProps) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("auth");

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [googleSubmitting, setGoogleSubmitting] = React.useState(false);

  const safeRedirect = React.useMemo(
    () => sanitizeNextPath(nextPath, locale),
    [nextPath, locale]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (!result || result.error) {
        setError(
          result?.code === "credentials" || result?.error === "CredentialsSignin"
            ? "Invalid email or password, or account temporarily locked after too many attempts."
            : "Unable to sign in right now. Please try again."
        );
        return;
      }

      router.push(safeRedirect);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setGoogleSubmitting(true);
    try {
      await signIn("google", { redirectTo: safeRedirect });
    } catch {
      setError("Unable to start Google sign-in right now.");
      setGoogleSubmitting(false);
    }
  }

  return (
    <AuthFormCard
      title={t("loginTitle")}
      subtitle={t("loginSubtitle")}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{t("noAccount")}</span>
          <Link
            href="/register"
            className="font-semibold text-forest-700 hover:text-spice-600 underline-offset-4 hover:underline"
          >
            {t("registerLink")}
          </Link>
        </div>
      }
    >
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-4 py-3 text-sm text-spice-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75]" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
          >
            {t("emailLabel")}
          </label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("emailPlaceholder")}
            disabled={submitting}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              {t("passwordLabel")}
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-forest-700 hover:text-spice-600 hover:underline"
            >
              {t("forgotLink")}
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={submitting || googleSubmitting}
          className="w-full"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t("signingIn")}</span>
            </>
          ) : (
            t("signInBtn")
          )}
        </Button>
      </form>

      {googleEnabled ? (
        <div className="space-y-4">
          <div className="relative flex items-center justify-center">
            <span className="h-px w-full bg-ivory-300" />
            <span className="bg-ivory-100 px-3 text-xs uppercase tracking-[0.14em] text-brown-700">
              {t("orDivider")}
            </span>
            <span className="h-px w-full bg-ivory-300" />
          </div>

          <Button
            type="button"
            variant="secondary"
            disabled={submitting || googleSubmitting}
            onClick={handleGoogleLogin}
            className="w-full"
          >
            {googleSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4 stroke-[1.5]" />
            )}
            <span>{t("googleBtn")}</span>
          </Button>
        </div>
      ) : (
        <p className="rounded-[10px] border border-dashed border-ivory-300 bg-ivory-200/50 px-3.5 py-2.5 text-xs text-brown-700">
          {t("googleUnconfigured")}
        </p>
      )}
    </AuthFormCard>
  );
}
