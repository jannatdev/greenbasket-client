"use client";

import { Suspense, type ReactNode } from "react";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { SidebarProvider, SidebarRail } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getDashboardNav, type DashboardSlug } from "@/lib/dashboard-nav";

interface DashboardShellProps {
  slug: DashboardSlug;
  children: ReactNode;
}

/**
 * Shared frame for every role dashboard:
 * - collapsible desktop sidebar (icon mode) with a Sheet on mobile
 * - sticky header with breadcrumbs, notifications and the user menu
 * - padded, width-constrained main content area
 */
export function DashboardShell({ slug, children }: DashboardShellProps) {
  const nav = getDashboardNav(slug);

  return (
    <TooltipProvider delay={75}>
      <SidebarProvider>
        {/* Both read `usePathname` for the active item; on dynamic routes
            (e.g. /dashboard/customer/orders/[id]) it is runtime-only, so the
            chrome streams in behind a boundary. */}
        <Suspense fallback={null}>
          <DashboardSidebar nav={nav} />
        </Suspense>
        <div
          data-slot="dashboard-inset"
          className="relative flex min-w-0 flex-1 flex-col bg-background"
        >
          <Suspense fallback={null}>
            <DashboardHeader nav={nav} />
          </Suspense>
          <div className="flex-1 px-4 py-6 md:px-6">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </div>
        </div>
        <SidebarRail />
      </SidebarProvider>
    </TooltipProvider>
  );
}
