"use client";

import * as React from "react";
import { AlertCircle, Loader2, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PrakritiLogo } from "@/components/brand/PrakritiLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AdminLoginClientProps {
  googleEnabled: boolean;
  allowlistConfigured: boolean;
  unauthorizedReason?: string | null;
}

export function AdminLoginClient({
  googleEnabled,
  allowlistConfigured,
  unauthorizedReason,
}: AdminLoginClientProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(
    unauthorizedReason ?? null
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError("Enter both your administrator email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const verifyRes = await fetch("/api/admin/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const verifyData = (await verifyRes.json()) as {
        authorized?: boolean;
        error?: string;
      };

      if (!verifyRes.ok || !verifyData.authorized) {
        setError(
          verifyData.error ??
            "Access denied. Only verified allowlisted administrators may sign in."
        );
        return;
      }

      const authRes = await signIn("credentials", {
        email: trimmedEmail,
        password,
        redirect: false,
      });

      if (!authRes || authRes.error) {
        setError("Authentication failed. Please check your credentials.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error verifying administrator session.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleAdminSignIn() {
    setError(null);
    setGoogleLoading(true);
    try {
      await signIn("google", { redirectTo: "/admin" });
    } catch {
      setError("Unable to launch Google OAuth sign-in.");
      setGoogleLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-ivory-200/70 flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[480px] overflow-hidden rounded-[18px] border border-ivory-300 bg-ivory-100 shadow-lift">
        <div className="bg-forest-800 px-6 py-7 sm:px-8 text-ivory-100 space-y-3">
          <PrakritiLogo tone="ivoryOnForest" compact />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-500 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              <span>Restricted Administrator Portal</span>
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-medium">
              Admin Sign In
            </h1>
            <p className="mt-1.5 text-sm text-ivory-200/85">
              Access is strictly limited to the two verified administrator email addresses in server configuration.
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          {!allowlistConfigured && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[10px] border border-gold-500/60 bg-ivory-200 px-4 py-3 text-sm text-brown-900"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" />
              <span>
                <code>ADMIN_EMAILS</code> is not configured in <code>.env.local</code> yet. Add up to two comma-separated emails and run{" "}
                <code>npm run admin:setup</code> (or sign in with an allowlisted verified Google account).
              </span>
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-[10px] border border-forest-700/20 bg-forest-100/60 px-4 py-3 text-xs text-forest-800">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
            <span>
              <strong>MFA Recommended:</strong> Keep Multi-Factor Authentication enabled on both authorized admin email / Google accounts.
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-4 py-3 text-sm text-spice-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
              >
                Admin Email
              </label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
              >
                Password
              </label>
              <PasswordInput
                id="admin-password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
              />
            </div>

            <Button
              type="submit"
              variant="forest"
              disabled={submitting || googleLoading || !allowlistConfigured}
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying Admin Access…</span>
                </>
              ) : (
                "Sign In to Admin Dashboard"
              )}
            </Button>
          </form>

          {googleEnabled && (
            <div className="space-y-3 pt-1">
              <div className="relative flex items-center justify-center">
                <span className="h-px w-full bg-ivory-300" />
                <span className="bg-ivory-100 px-3 text-xs uppercase tracking-[0.14em] text-brown-700">
                  or
                </span>
                <span className="h-px w-full bg-ivory-300" />
              </div>
              <Button
                type="button"
                variant="secondary"
                disabled={submitting || googleLoading || !allowlistConfigured}
                onClick={handleGoogleAdminSignIn}
                className="w-full"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4 stroke-[1.5]" />
                )}
                <span>Continue with Google (Allowlisted Admin)</span>
              </Button>
            </div>
          )}

          <div className="border-t border-ivory-300 pt-4 flex items-center justify-between text-xs text-brown-700">
            <span>Public admin signup is disabled.</span>
            <Link
              href="/en"
              className="font-semibold text-forest-700 hover:underline"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
