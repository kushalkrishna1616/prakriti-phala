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

  const host = request.headers.get("host");
  if (!host) return false;

  try {
    const originUrl = new URL(origin);
    if (originUrl.host === host) return true;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (appUrl) {
      return originUrl.origin === new URL(appUrl).origin;
    }
    return false;
  } catch {
    return false;
  }
}
