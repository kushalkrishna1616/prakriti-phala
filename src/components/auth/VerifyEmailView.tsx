"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";

interface VerifyEmailViewProps {
  token: string;
}

export function VerifyEmailView({ token }: VerifyEmailViewProps) {
  const t = useTranslations("auth");
  const [status, setStatus] = React.useState<
    "loading" | "success" | "error" | "missing"
  >(token ? "loading" : "missing");
  const [errorMessage, setErrorMessage] = React.useState<string>("");

  React.useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = (await res.json()) as {
          verified?: boolean;
          error?: string;
        };

        if (cancelled) return;
        if (!res.ok || !data.verified) {
          setStatus("error");
          setErrorMessage(
            data.error ?? "This verification link is invalid or has expired."
          );
          return;
        }
        setStatus("success");
      } catch {
        if (!cancelled) {
          setStatus("error");
          setErrorMessage("Network error verifying email. Please try again.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <AuthFormCard
      title={t("verifyTitle")}
      subtitle={t("verifySubtitle")}
      footer={
        <Link
          href="/account"
          className="font-semibold text-forest-700 hover:text-spice-600 underline-offset-4 hover:underline"
        >
          {t("goToAccount")}
        </Link>
      }
    >
      {status === "loading" && (
        <div className="flex items-center gap-3 py-4 text-sm text-brown-700">
          <Loader2 className="h-5 w-5 animate-spin text-forest-700" />
          <span>{t("verifyLoading")}</span>
        </div>
      )}

      {status === "missing" && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-4 py-3 text-sm text-spice-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75]" />
          <span>{t("verifyMissingToken")}</span>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-4 py-3 text-sm text-spice-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75]" />
            <span>{errorMessage}</span>
          </div>
          <Button asChild variant="secondary" className="w-full">
            <Link href="/login">{t("loginLink")}</Link>
          </Button>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[10px] border border-forest-700/30 bg-forest-100/70 px-4 py-4 text-sm text-forest-800"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 stroke-[1.75] text-forest-700" />
            <span>{t("verifySuccess")}</span>
          </div>
          <Button asChild variant="primary" className="w-full">
            <Link href="/account">{t("goToAccount")}</Link>
          </Button>
        </div>
      )}
    </AuthFormCard>
  );
}
