"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";

import { useAuth } from "@/contexts/auth-context";
import { dashboardRoot } from "@/lib/dashboard-nav";
import { loginUrlFor } from "@/lib/auth-redirect";
import { DashboardContentSkeleton } from "@/components/dashboard/skeletons";

/**
 * Client-side gate for `/dashboard/admin/*`:
 * - anonymous visitors are sent to the login page and return here after
 *   signing in,
 * - signed-in non-admins (customers, store managers) are sent to their
 *   own dashboard,
 * - until the session resolves, the standard dashboard skeleton is shown.
 *
 * This is a convenience only — every admin API call is independently
 * verified against the authenticated role on the backend (`requireAdmin`),
 * so the frontend guard is never the security boundary.
 */
export function AdminRouteGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isPending } = useAuth();

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace(loginUrlFor(pathname));
      return;
    }
    if (user.role !== "admin") {
      router.replace(dashboardRoot(user.role));
    }
  }, [isPending, user, pathname, router]);

  if (isPending || !user || user.role !== "admin") {
    return <DashboardContentSkeleton />;
  }

  return <>{children}</>;
}
