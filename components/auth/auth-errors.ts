/**
 * Helpers that translate Better Auth / fetch errors into user-facing
 * results for the Login and Register forms.
 *
 * Better Auth clients return a BetterFetchError whose `.error` (or
 * `.data`) property holds the API error body: `{ code, message, status }`.
 * Older/normalized shapes expose `code`/`message` directly, so both are
 * checked.
 *
 * The result carries either a message key from the `auth` namespace —
 * resolved with `t` at the call site — or the raw `message` returned by
 * the API, which is passed through to the UI unchanged.
 */

interface ErrorParts {
  code: string;
  message: string;
  status?: number;
}

/** Keys in `messages/<locale>/auth.json` used for owned fallback copy. */
export type AuthErrorKey =
  | "errors.accountExists"
  | "errors.passwordRequirements"
  | "errors.signUpFailed"
  | "errors.incorrectCredentials"
  | "errors.signInFailed"
  | "errors.googleNotConfigured"
  | "errors.googleDenied"
  | "errors.googleFailed"
  | "validation.emailInvalid";

export type AuthErrorResult =
  | { key: AuthErrorKey }
  | { message: string };

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

function unpack(error: unknown): ErrorParts {
  const root = asRecord(error);
  if (!root) return { code: "", message: "" };

  const nested = asRecord(root.error) ?? asRecord(root.data);
  const code = asString(nested?.code) || asString(root.code);
  const message = asString(nested?.message) || asString(root.message);
  const status = asNumber(nested?.status) ?? asNumber(root.status);

  return { code, message, status };
}

/** Prefer the server-provided message; otherwise fall back to our key. */
function orKey(message: string, key: AuthErrorKey): AuthErrorResult {
  return message ? { message } : { key };
}

/** Registration (sign-up) failures. */
export function describeSignUpError(error: unknown): AuthErrorResult {
  const { code, message } = unpack(error);
  const haystack = `${code} ${message}`.toLowerCase();

  if (
    haystack.includes("already_exists") ||
    haystack.includes("already exists")
  ) {
    return { key: "errors.accountExists" };
  }
  if (haystack.includes("password")) {
    return orKey(message, "errors.passwordRequirements");
  }
  if (haystack.includes("email")) {
    return orKey(message, "validation.emailInvalid");
  }
  return orKey(message, "errors.signUpFailed");
}

/** Email/password sign-in failures. */
export function describeSignInError(error: unknown): AuthErrorResult {
  const { code, message, status } = unpack(error);
  const haystack = `${code} ${message}`.toLowerCase();

  if (
    status === 401 ||
    haystack.includes("invalid_email_or_password") ||
    haystack.includes("invalid email or password")
  ) {
    return { key: "errors.incorrectCredentials" };
  }
  if (haystack.includes("email")) {
    return orKey(message, "validation.emailInvalid");
  }
  return orKey(message, "errors.signInFailed");
}

/** Google OAuth failures (including missing backend configuration). */
export function describeSocialError(error: unknown): AuthErrorResult {
  const { code, message } = unpack(error);
  const haystack = `${code} ${message}`.toLowerCase();

  if (
    haystack.includes("client_id_and_secret") ||
    haystack.includes("client id")
  ) {
    return { key: "errors.googleNotConfigured" };
  }
  if (haystack.includes("access_denied") || haystack.includes("denied")) {
    return { key: "errors.googleDenied" };
  }
  return orKey(message, "errors.googleFailed");
}
