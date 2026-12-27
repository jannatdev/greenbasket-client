"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import type { DashboardNavItem } from "@/lib/dashboard-nav";

interface SidebarNavProps {
  items: DashboardNavItem[];
}

/** Role-specific menu with active highlighting based on the pathname. */
export function SidebarNav({ items }: SidebarNavProps) {
  const pathname = usePathname();
  const t = useTranslations("dashboard");

  return (
    <SidebarMenu>
      {items.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              render={<Link href={item.href} />}
              isActive={isActive}
              tooltip={t(`navItems.${item.labelKey}`)}
              className="data-active:font-semibold"
            >
              <item.icon aria-hidden="true" />
              <span>{t(`navItems.${item.labelKey}`)}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
