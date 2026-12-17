import type { Metadata } from "next";
import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Store Manager Dashboard — GreenBasket",
  description:
    "Store overview, product management, inventory and order handling.",
};

/** Layout for `/dashboard/store-manager/*` — manager navigation only. */
export default function StoreManagerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <DashboardShell slug="store-manager">{children}</DashboardShell>;
}
