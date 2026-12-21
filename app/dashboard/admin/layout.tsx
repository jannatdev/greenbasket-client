import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminRouteGuard } from "@/components/dashboard/admin-route-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Admin Dashboard — GreenBasket",
  description:
    "Platform administration: managers, stores, categories, transactions and analytics.",
};

/** Layout for `/dashboard/admin/*` — admin navigation only. */
export default function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AdminRouteGuard>
      <DashboardShell slug="admin">{children}</DashboardShell>
    </AdminRouteGuard>
  );
}
