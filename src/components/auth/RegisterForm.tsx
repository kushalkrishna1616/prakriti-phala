"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/lib/i18n/navigation";

export function RegisterForm() {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("auth");

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (password !== confirmPassword) {
      setError(t("passwordsMismatch"));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          locale,
        }),
      });

      const data = (await response.json()) as {
        created?: boolean;
        emailConfigured?: boolean;
        verificationSent?: boolean;
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Unable to create account.");
        return;
      }

      setSuccessMessage(
        data.verificationSent
          ? t("registerSuccessEmailSent")
          : t("registerSuccessNoSmtp")
      );
      setPassword("");
      setConfirmPassword("");
    } catch {
      setError("Network error while creating your account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFormCard
      title={t("registerTitle")}
      subtitle={t("registerSubtitle")}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{t("hasAccount")}</span>
          <Link
            href="/login"
            className="font-semibold text-forest-700 hover:text-spice-600 underline-offset-4 hover:underline"
          >
            {t("loginLink")}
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

      {successMessage ? (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[10px] border border-forest-700/30 bg-forest-100/70 px-4 py-4 text-sm text-forest-800"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 stroke-[1.75] text-forest-700" />
            <span>{successMessage}</span>
          </div>

          <Button asChild variant="primary" className="w-full">
            <Link href="/login">{t("signInBtn")}</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="register-name"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              {t("nameLabel")}
            </label>
            <Input
              id="register-name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("namePlaceholder")}
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              {t("emailLabel")}
            </label>
            <Input
              id="register-email"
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
            <label
              htmlFor="register-phone"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              {t("phoneLabel")}
            </label>
            <Input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t("phonePlaceholder")}
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              {t("passwordLabel")}
            </label>
            <PasswordInput
              id="register-password"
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
              htmlFor="register-confirm-password"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              {t("confirmPasswordLabel")}
            </label>
            <PasswordInput
              id="register-confirm-password"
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
                <span>{t("creatingAccount")}</span>
              </>
            ) : (
              t("createAccountBtn")
            )}
          </Button>
        </form>
      )}
    </AuthFormCard>
  );
}
