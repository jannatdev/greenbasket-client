/**
 * JWT auth API — email/password sign-up/sign-in, the current session
 * (`GET /me`), the Google (Better Auth) → JWT exchange and logout.
 *
 * Built on the shared `apiFetch` transport so every call carries
 * `credentials: "include"` (the httpOnly `accessToken` cookie is the
 * session) and consistent error handling. Successful login/exchange
 * stores the returned JWT for `Authorization: Bearer` on the current
 * page load; the cookie covers subsequent reloads.
 */

import { apiFetch, setSessionToken } from "@/lib/api/http";

/** Public user shape returned by the auth endpoints. */
export interface AuthUserPayload {
  id: string;
  name: string;
  email: string;
  image: string | null;
  phone: string | null;
  role: string;
}

interface AuthData {
  user: AuthUserPayload;
  /** JWT — attached as `Authorization: Bearer` until the next reload. */
  token?: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  /** `normal-user` (shopper) or `store-manager` — never admin. */
  role?: string;
  /** Hosted avatar URL uploaded before registration. */
  image?: string;
}

/**
 * POST /api/v1/auth/login — verifies credentials and sets the httpOnly
 * JWT cookie. Throws `ApiError` with the server's message (e.g.
 * "Invalid email or password") on failure.
 */
export async function login(
  email: string,
  password: string,
): Promise<AuthUserPayload> {
  const payload = await apiFetch<{ data?: AuthData }>("/api/v1/auth/login", {
    method: "POST",
    body: { email, password },
  });
  if (!payload.data?.user) {
    throw new Error("Login failed. Please try again.");
  }
  if (payload.data.token) setSessionToken(payload.data.token);
  return payload.data.user;
}

/**
 * POST /api/v1/auth/register — creates a normal-user or store-manager
 * account. Does not sign the user in (the form redirects to /login).
 */
export async function register(
  input: RegisterInput,
): Promise<AuthUserPayload> {
  const payload = await apiFetch<{ data?: { user?: AuthUserPayload } }>(
    "/api/v1/auth/register",
    { method: "POST", body: input },
  );
  if (!payload.data?.user) {
    throw new Error("Registration failed. Please try again.");
  }
  return payload.data.user;
}

/**
 * GET /api/v1/auth/me — the current JWT (or Better Auth session)
 * profile. Throws `ApiError` with `status === 401` when signed out.
 */
export async function fetchMe(): Promise<AuthUserPayload> {
  const payload = await apiFetch<{ data?: AuthUserPayload }>(
    "/api/v1/auth/me",
    { cache: "no-store" },
  );
  if (!payload.data) {
    throw new Error("Session could not be loaded.");
  }
  return payload.data;
}

/**
 * POST /api/v1/auth/session-exchange — swaps a verified Better Auth
 * session token (Google sign-in) for a JWT cookie + Bearer token.
 */
export async function exchangeSession(
  betterAuthToken: string,
): Promise<AuthUserPayload> {
  const payload = await apiFetch<{ data?: AuthData }>(
    "/api/v1/auth/session-exchange",
    { method: "POST", body: { token: betterAuthToken } },
  );
  if (!payload.data?.user) {
    throw new Error("Session could not be established.");
  }
  if (payload.data.token) setSessionToken(payload.data.token);
  return payload.data.user;
}

/**
 * POST /api/v1/auth/logout — clears the JWT cookie and the local
 * Bearer token. Always resolves (sign-out must never leave the UI
 * stuck in a signed-in state).
 */
export async function logout(): Promise<void> {
  setSessionToken(null);
  try {
    await apiFetch("/api/v1/auth/logout", { method: "POST" });
  } catch {
    // Cookie may already be gone — the local token is cleared regardless.
  }
}
