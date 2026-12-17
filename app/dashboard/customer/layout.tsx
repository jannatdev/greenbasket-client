import type { Metadata } from "next";
import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Customer Dashboard — GreenBasket",
  description: "Cart, checkout, order history and profile.",
};

/** Layout for `/dashboard/customer/*` — customer navigation only. */
export default function CustomerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <DashboardShell slug="customer">{children}</DashboardShell>;
}
