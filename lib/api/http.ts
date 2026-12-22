/**
 * Shared transport for every Express API call:
 * - one base URL for the backend,
 * - the JWT session token attached as `Authorization: Bearer …`
 *   (set once by `lib/api/auth.ts` on login/exchange, so no call site
 *   has to thread it),
 * - `credentials: "include"` so the httpOnly `accessToken` cookie is
 *   sent as the persistent session (the server accepts either proof),
 * - consistent JSON error handling with an actionable network message.
 */

/** Backend API base URL (Express server). */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** JWT session token currently signed in (module-level cache). */
let sessionToken: string | null = null;

/**
 * Stores/clears the JWT used on subsequent API requests as
 * `Authorization: Bearer`. Called from `lib/api/auth.ts` on
 * login/session-exchange and cleared on logout.
 */
export function setSessionToken(token: string | null): void {
  sessionToken = token;
}

/** The token currently attached to API requests (for tests/debug). */
export function getSessionToken(): string | null {
  return sessionToken;
}

/** Error thrown when the API rejects a request or cannot be reached. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiErrorPayload {
  success?: boolean;
  message?: string;
}

export interface ApiFetchOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** JSON body — sent as `Content-Type: application/json`. */
  body?: unknown;
  /** Query params; `undefined`/`null`/empty values are skipped. */
  query?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
  /**
   * Attach the session token / cookie (default `true`).
   * Set `false` for public endpoints (shop catalog, public store profile)
   * so they never trigger auth preflights or fail when a session changes.
   */
  auth?: boolean;
  cache?: RequestCache;
}

/**
 * Wraps a network-level failure (API not running, wrong host, blocked by
 * the browser's CORS policy…) with an actionable message instead of the
 * bare "Failed to fetch" a page would otherwise display.
 */
const networkError = (path: string, caught: unknown): ApiError => {
  const detail =
    caught instanceof Error && caught.message ? caught.message : "network error";
  return new ApiError(
    `Could not reach the GreenBasket API at ${API_BASE_URL}${path} (${detail}). ` +
      "Start the backend with `npm run dev` inside greenbasket-server, then retry.",
    0,
  );
};

/**
 * Performs an API request and returns the parsed JSON payload.
 * Throws `ApiError` when the server responds with an error status or
 * `success: false`, so callers only handle the happy path.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { method = "GET", body, query, signal, auth = true, cache } = options;

  const url = new URL(`${API_BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  // Server-side proof of the session (verified against MongoDB).
  if (auth && sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      // Cookie fallback: lets the Express API verify the same session
      // when no Bearer token is available (cross-origin, hence CORS
      // `credentials: true` on the server). Public requests omit auth so
      // they behave identically for anonymous and signed-in visitors.
      credentials: auth ? "include" : "omit",
      ...(cache ? { cache } : {}),
      ...(signal ? { signal } : {}),
    });
  } catch (caught) {
    throw networkError(path, caught);
  }

  const payload = (await response.json().catch(() => null)) as
    | (ApiErrorPayload & T)
    | null;

  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      payload?.message ?? `The request failed (${response.status}).`,
      response.status,
    );
  }

  return payload as T;
}
