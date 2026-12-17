import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins"
import type { auth } from "@/lib/auth"

export const authClient = createAuthClient({
  
    baseURL: "http://localhost:3000",
    // Surfaces server-defined additional fields (e.g. `role`) on
    // session users and signUp payloads.
    plugins: [inferAdditionalFields<typeof auth>()],
})

export const { signIn, signUp, useSession } = createAuthClient()
