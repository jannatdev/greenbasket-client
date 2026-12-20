import type { ReactNode } from "react";

/**
 * Dashboard route layout. The app-wide `AuthProvider` and `CartProvider`
 * already live in `app/layout.tsx`, so nesting a second provider here is
 * unnecessary and avoided to keep a single shared session context.
 */
export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
