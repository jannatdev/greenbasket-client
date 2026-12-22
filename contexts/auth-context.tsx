"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError } from "@/lib/api/http";
import { authClient } from "@/lib/auth.client";
import { exchangeSession, fetchMe, logout } from "@/lib/api/auth";
import type { AuthUser, UserRole } from "@/lib/types";

interface AuthContextValue {
  user: AuthUser | null;
  /** True while the session request is still in flight. */
  isPending: boolean;
  signOut: () => Promise<void>;
  /** Re-reads the session after profile updates. */
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Maps the API profile onto the navbar's AuthUser shape. */
function toAuthUser(
  profile:
    | {
        id?: string;
        name?: string | null;
        email?: string | null;
        image?: string | null;
        phone?: string | null;
        role?: string | null;
      }
    | null
    | undefined,
): AuthUser | null {
  if (!profile?.id && !profile?.email && !profile?.name) return null;

  const role: UserRole =
    profile.role === "store-manager" || profile.role === "admin"
      ? profile.role
      : "normal-user";

  return {
    id: profile.id,
    name: profile.name?.trim() || profile.email?.split("@")[0] || "User",
    email: profile.email ?? undefined,
    image:
      typeof profile.image === "string" && profile.image.trim()
        ? profile.image.trim()
        : undefined,
    phone:
      typeof profile.phone === "string" && profile.phone.trim()
        ? profile.phone.trim()
        : undefined,
    role,
  };
}

/**
 * The app's session source: a JWT (httpOnly `accessToken` cookie set by
 * `POST /api/v1/auth/login` or the Google session exchange), loaded via
 * `GET /api/v1/auth/me`.
 *
 * When no JWT exists, a live Better Auth session (Google sign-in) is
 * exchanged for one, so every sign-in method ends up with the same JWT
 * session the rest of the API verifies.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  /** The JWT lookup has finished at least once. */
  const [jwtChecked, setJwtChecked] = useState(false);
  /** The Better Auth exchange attempt has finished (only matters signed out). */
  const [baChecked, setBaChecked] = useState(false);
  /** Invalidates in-flight lookups when a newer one starts (or on sign-out). */
  const lookupIdRef = useRef(0);

  const loadSession = useCallback(async (): Promise<void> => {
    const id = ++lookupIdRef.current;
    const alive = () => id === lookupIdRef.current;

    // 1) The JWT session — cookie or Bearer, verified server-side.
    try {
      const profile = await fetchMe();
      if (!alive()) return;
      setUser(toAuthUser(profile));
      setJwtChecked(true);
      return;
    } catch (error) {
      if (!alive()) return;
      if (!(error instanceof ApiError) || error.status !== 401) {
        // Network/5xx problems are logged, not shown as "signed out" errors.
        console.warn("[auth] session lookup failed:", error);
      }
      setUser(null);
      setJwtChecked(true);
    }

    // 2) Signed out — check for a Better Auth session (Google sign-in)
    //    and exchange it for a JWT so the identities converge.
    try {
      const { data } = await authClient.getSession();
      if (!alive()) return;
      const betterAuthToken = data?.session?.token;
      if (betterAuthToken) {
        const profile = await exchangeSession(betterAuthToken);
        if (!alive()) return;
        setUser(toAuthUser(profile));
      }
    } catch (error) {
      if (alive()) console.warn("[auth] session exchange failed:", error);
    } finally {
      if (alive()) setBaChecked(true);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await loadSession();
    })();
  }, [loadSession]);

  const signOut = useCallback(async () => {
    // Invalidate any in-flight lookup so it cannot re-apply a stale user.
    lookupIdRef.current += 1;
    setUser(null);
    setJwtChecked(true);
    setBaChecked(true);

    await logout(); // clears the JWT cookie + local Bearer token
    try {
      await authClient.signOut(); // ends the Better Auth session (Google)
    } catch {
      // No Better Auth session to end — the JWT is already cleared.
    }
  }, []);

  const refreshSession = useCallback(async () => {
    await loadSession();
  }, [loadSession]);

  const isPending = !jwtChecked || (user === null && !baChecked);

  const value = useMemo(
    () => ({ user, isPending, signOut, refreshSession }),
    [user, isPending, signOut, refreshSession],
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
