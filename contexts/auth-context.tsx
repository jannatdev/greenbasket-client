"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";

import { authClient } from "@/lib/auth.client";
import type { AuthUser, UserRole } from "@/lib/types";

interface AuthContextValue {
  user: AuthUser | null;
  /** True while the session request is still in flight. */
  isPending: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Maps a Better Auth session user onto the navbar's AuthUser shape. */
function toAuthUser(
  sessionUser:
    | {
        id?: string;
        name?: string | null;
        email?: string | null;
        role?: string | null;
      }
    | null
    | undefined,
): AuthUser | null {
  if (!sessionUser?.name) return null;

  const role: UserRole =
    sessionUser.role === "store-manager" || sessionUser.role === "admin"
      ? sessionUser.role
      : "normal-user";

  return {
    id: sessionUser.id,
    name: sessionUser.name,
    email: sessionUser.email ?? undefined,
    role,
  };
}

/**
 * Bridges the Better Auth session (lib/auth.client.ts) into the navbar.
 * The navbar switches between its before-login / after-login variants
 * based on this state.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isPending } = authClient.useSession();

  const user = toAuthUser(data?.user);

  const signOut = useCallback(async () => {
    await authClient.signOut();
  }, []);

  const value = useMemo(
    () => ({ user, isPending, signOut }),
    [user, isPending, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
