"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/lib/i18n/navigation";

interface ForgotPasswordFormProps {
  emailConfigured: boolean;
}

export function ForgotPasswordForm({
  emailConfigured,
}: ForgotPasswordFormProps) {
  const locale = useLocale() as "en" | "te";
  const t = useTranslations("auth");

  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSent(false);

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          locale,
        }),
      });

      const data = (await response.json()) as {
        sent?: boolean;
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Unable to request password reset.");
        return;
      }

      setSent(Boolean(data.sent));
    } catch {
      setError("Network error while sending request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFormCard
      title={t("forgotTitle")}
      subtitle={t("forgotSubtitle")}
      footer={
        <Link
          href="/login"
          className="font-semibold text-forest-700 hover:text-spice-600 underline-offset-4 hover:underline"
        >
          {t("backToLogin")}
        </Link>
      }
    >
      {!emailConfigured && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-gold-500/60 bg-ivory-200 px-4 py-3 text-sm text-brown-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75] text-gold-ink" />
          <span>
            SMTP transactional email is not configured in <code>.env.local</code> yet. Add{" "}
            <code>EMAIL_SERVER_*</code> credentials to enable live password reset links.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-4 py-3 text-sm text-spice-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75]" />
          <span>{error}</span>
        </div>
      )}

      {sent ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[10px] border border-forest-700/30 bg-forest-100/70 px-4 py-4 text-sm text-forest-800"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 stroke-[1.75] text-forest-700" />
          <span>{t("forgotSuccess")}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              {t("emailLabel")}
            </label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("emailPlaceholder")}
              disabled={submitting}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={submitting || !emailConfigured}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("sendingReset")}</span>
              </>
            ) : (
              t("sendResetBtn")
            )}
          </Button>
        </form>
      )}
    </AuthFormCard>
  );
}
