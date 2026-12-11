import type { NextRequest } from "next/server";

/**
 * Verifies same-origin requests on state-changing routes as CSRF defense-in-depth
 * alongside SameSite=Lax HttpOnly session cookies.
 */
export function verifySameOrigin(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite === "cross-site") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser / same-origin form post fallback

  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host");
  if (!host) return false;

  try {
    const originUrl = new URL(origin);
    if (originUrl.host === host || originUrl.host === request.headers.get("host")) {
      return true;
    }

    for (const candidate of [
      process.env.SITE_URL?.trim(),
      process.env.AUTH_URL?.trim(),
      process.env.NEXT_PUBLIC_APP_URL?.trim(),
    ]) {
      if (candidate && originUrl.origin === new URL(candidate).origin) {
        return true;
      }
    }

    for (const vercelHost of [
      process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim(),
      process.env.VERCEL_URL?.trim(),
    ]) {
      if (vercelHost && originUrl.host === vercelHost) {
        return true;
      }
    }

    return false;
  } catch {
    return false;
  }
}
