import nodemailer from "nodemailer";

export function isEmailServiceConfigured(): boolean {
  return Boolean(
    process.env.EMAIL_SERVER_HOST?.trim() &&
      process.env.EMAIL_SERVER_USER?.trim() &&
      process.env.EMAIL_SERVER_PASSWORD?.trim() &&
      process.env.EMAIL_FROM?.trim()
  );
}

export interface EmailDispatchResult {
  configured: boolean;
  sent: boolean;
}

function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim()?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

function createTransporter() {
  const port = Number(process.env.EMAIL_SERVER_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.EMAIL_SERVER_HOST?.trim(),
    port,
    secure: port === 465,
    auth: {
      user: process.env.EMAIL_SERVER_USER?.trim(),
      pass: process.env.EMAIL_SERVER_PASSWORD?.trim(),
    },
  });
}

export async function sendVerificationEmail(params: {
  to: string;
  name: string;
  rawToken: string;
  locale?: "en" | "te";
}): Promise<EmailDispatchResult> {
  if (!isEmailServiceConfigured()) {
    return { configured: false, sent: false };
  }

  const locale = params.locale === "te" ? "te" : "en";
  const verifyUrl = `${getAppBaseUrl()}/${locale}/verify-email?token=${encodeURIComponent(params.rawToken)}`;

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: params.to,
      subject:
        locale === "te"
          ? "ప్రకృతి ఫల — మీ ఇమెయిల్‌ను ధృవీకరించండి"
          : "Prakriti Phala — Verify your email address",
      text: `Namaskaram ${params.name},\n\nPlease verify your Prakriti Phala account using this link (valid for 24 hours):\n${verifyUrl}\n`,
      html: `
        <div style="background:#F7F2E5;color:#39291F;padding:32px;font-family:Georgia,serif;border:1px solid #DDD3BA;">
          <h2 style="color:#345237;margin:0 0 12px;">ప్రకృతి ఫల · Prakriti Phala</h2>
          <p style="font-family:sans-serif;font-size:15px;line-height:1.6;">Namaskaram ${params.name.replace(/[<>&]/g, "")},</p>
          <p style="font-family:sans-serif;font-size:15px;line-height:1.6;">Please confirm your email address to verify your Prakriti Phala account. This link expires in 24 hours.</p>
          <p style="margin:24px 0;"><a href="${verifyUrl}" style="background:#A43D29;color:#F7F2E5;padding:12px 24px;border-radius:999px;text-decoration:none;font-family:sans-serif;font-weight:600;">Verify Email</a></p>
          <p style="font-family:sans-serif;font-size:12px;color:#5A4637;">If you did not create an account, you can safely ignore this message.</p>
        </div>
      `,
    });
    return { configured: true, sent: true };
  } catch (err: unknown) {
    console.error(
      "Verification email dispatch failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return { configured: true, sent: false };
  }
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  rawToken: string;
  locale?: "en" | "te";
}): Promise<EmailDispatchResult> {
  if (!isEmailServiceConfigured()) {
    return { configured: false, sent: false };
  }

  const locale = params.locale === "te" ? "te" : "en";
  const resetUrl = `${getAppBaseUrl()}/${locale}/reset-password?token=${encodeURIComponent(params.rawToken)}`;

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: params.to,
      subject:
        locale === "te"
          ? "ప్రకృతి ఫల — పాస్‌వర్డ్ మార్చుకోండి"
          : "Prakriti Phala — Reset your password",
      text: `Namaskaram ${params.name},\n\nUse this single-use link to reset your Prakriti Phala password (valid for 30 minutes):\n${resetUrl}\n`,
      html: `
        <div style="background:#F7F2E5;color:#39291F;padding:32px;font-family:Georgia,serif;border:1px solid #DDD3BA;">
          <h2 style="color:#345237;margin:0 0 12px;">ప్రకృతి ఫల · Prakriti Phala</h2>
          <p style="font-family:sans-serif;font-size:15px;line-height:1.6;">Namaskaram ${params.name.replace(/[<>&]/g, "")},</p>
          <p style="font-family:sans-serif;font-size:15px;line-height:1.6;">A password reset was requested for your account. This single-use link expires in 30 minutes.</p>
          <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#A43D29;color:#F7F2E5;padding:12px 24px;border-radius:999px;text-decoration:none;font-family:sans-serif;font-weight:600;">Reset Password</a></p>
          <p style="font-family:sans-serif;font-size:12px;color:#5A4637;">If you did not request this, no change has been made to your password.</p>
        </div>
      `,
    });
    return { configured: true, sent: true };
  } catch (err: unknown) {
    console.error(
      "Password reset email dispatch failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return { configured: true, sent: false };
  }
}
