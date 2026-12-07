"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const t = useTranslations("auth");

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Missing password reset token.");
      return;
    }

    if (password !== confirmPassword) {
      setError(t("passwordsMismatch"));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = (await response.json()) as {
        reset?: boolean;
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Unable to update password.");
        return;
      }

      setDone(true);
      setPassword("");
      setConfirmPassword("");
    } catch {
      setError("Network error while resetting password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFormCard
      title={t("resetTitle")}
      subtitle={t("resetSubtitle")}
      footer={
        <Link
          href="/login"
          className="font-semibold text-forest-700 hover:text-spice-600 underline-offset-4 hover:underline"
        >
          {t("backToLogin")}
        </Link>
      }
    >
      {!token ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-4 py-3 text-sm text-spice-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75]" />
          <span>
            Reset token is missing from this URL. Request a new link from{" "}
            <Link href="/forgot-password" className="underline font-semibold">
              Forgot Password
            </Link>
            .
          </span>
        </div>
      ) : done ? (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[10px] border border-forest-700/30 bg-forest-100/70 px-4 py-4 text-sm text-forest-800"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 stroke-[1.75] text-forest-700" />
            <span>{t("resetSuccess")}</span>
          </div>

          <Button asChild variant="primary" className="w-full">
            <Link href="/login">{t("signInBtn")}</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-4 py-3 text-sm text-spice-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75]" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="reset-password"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              {t("passwordLabel")}
            </label>
            <PasswordInput
              id="reset-password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
            <p className="text-xs text-brown-700">{t("passwordHint")}</p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reset-confirm-password"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              {t("confirmPasswordLabel")}
            </label>
            <PasswordInput
              id="reset-confirm-password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={submitting}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={submitting}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("savingNewPassword")}</span>
              </>
            ) : (
              t("saveNewPasswordBtn")
            )}
          </Button>
        </form>
      )}
    </AuthFormCard>
  );
}
