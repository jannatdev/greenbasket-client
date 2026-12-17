import type { ReactNode } from "react";

import { AuthProvider } from "@/contexts/auth-context";

/**
 * Provides the Better Auth session to the dashboard shell (header and
 * sidebar). Route protection and role checks are added in a later phase.
 */
export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AuthProvider>{children}</AuthProvider>;
}
