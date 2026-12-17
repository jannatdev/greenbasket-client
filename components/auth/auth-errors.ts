/**
 * Helpers that translate Better Auth / fetch errors into user-facing
 * messages for the Login and Register forms.
 *
 * Better Auth clients return a BetterFetchError whose `.error` (or
 * `.data`) property holds the API error body: `{ code, message, status }`.
 * Older/normalized shapes expose `code`/`message` directly, so both are
 * checked.
 */

interface ErrorParts {
  code: string;
  message: string;
  status?: number;
}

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

/** Registration (sign-up) failures. */
export function describeSignUpError(error: unknown): string {
  const { code, message } = unpack(error);
  const haystack = `${code} ${message}`.toLowerCase();

  if (
    haystack.includes("already_exists") ||
    haystack.includes("already exists")
  ) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (haystack.includes("password")) {
    return (
      message ||
      "Password must be at least 6 characters with both uppercase and lowercase letters."
    );
  }
  if (haystack.includes("email")) {
    return message || "Please enter a valid email address.";
  }
  return (
    message || "Something went wrong while creating your account. Please try again."
  );
}

/** Email/password sign-in failures. */
export function describeSignInError(error: unknown): string {
  const { code, message, status } = unpack(error);
  const haystack = `${code} ${message}`.toLowerCase();

  if (
    status === 401 ||
    haystack.includes("invalid_email_or_password") ||
    haystack.includes("invalid email or password")
  ) {
    return "Incorrect email or password.";
  }
  if (haystack.includes("email")) {
    return message || "Please enter a valid email address.";
  }
  return message || "Sign in failed. Please try again.";
}

/** Google OAuth failures (including missing backend configuration). */
export function describeSocialError(error: unknown): string {
  const { code, message } = unpack(error);
  const haystack = `${code} ${message}`.toLowerCase();

  if (
    haystack.includes("client_id_and_secret") ||
    haystack.includes("client id")
  ) {
    return "Google sign-in is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the environment, then restart the server.";
  }
  if (haystack.includes("access_denied") || haystack.includes("denied")) {
    return "Google sign-in was cancelled or denied.";
  }
  return message || "Google sign-in failed. Please try again.";
}
