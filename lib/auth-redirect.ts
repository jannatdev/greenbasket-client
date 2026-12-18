/**
 * Post-login redirect helpers.
 *
 * Protected pages send unauthenticated visitors to
 * `/login?redirect=<original path>`; the login form reads the value back
 * with `readRedirectParam()` so users land exactly where they started.
 */

/**
 * Accepts only same-origin application paths.
 * `/shop/6b25…` ✓, `//evil.com` ✗, `https://evil.com` ✗, `/\\evil.com` ✗.
 */
export function sanitizeRedirect(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return null;
  }
  // Never bounce straight back to an auth page.
  if (raw === "/login" || raw.startsWith("/login?")) return null;
  if (raw === "/register" || raw.startsWith("/register?")) return null;
  return raw;
}

/** Reads `?redirect=…` from the current URL (client only). */
export function readRedirectParam(): string | null {
  if (typeof window === "undefined") return null;

  return sanitizeRedirect(
    new URLSearchParams(window.location.search).get("redirect"),
  );
}

/** Login URL that returns to `path` after a successful sign-in. */
export function loginUrlFor(path: string): string {
  return `/login?redirect=${encodeURIComponent(path)}`;
}
