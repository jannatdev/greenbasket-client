import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins"
import type { auth } from "@/lib/auth"

/**
 * Origin of the Better Auth handler (`app/api/auth/[...all]` in this app).
 *
 * Resolved from the page's own origin so the same build works on
 * `localhost:3000` and on Vercel. Hardcoding `http://localhost:3000` here
 * made every Google sign-in request from the deployed site call the
 * developer's machine over plain HTTP, which the browser blocks — sign-up
 * then failed with a network/fetch error.
 *
 * `NEXT_PUBLIC_BETTER_AUTH_URL` overrides it only when the handler is
 * hosted on a different origin than the page.
 */
const authBaseUrl =
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
  (typeof window !== "undefined" ? window.location.origin : undefined)

export const authClient = createAuthClient({
  ...(authBaseUrl ? { baseURL: authBaseUrl } : {}),
  // Surfaces server-defined additional fields (e.g. `role`) on
  // session users and signUp payloads.
  plugins: [inferAdditionalFields<typeof auth>()],
})
