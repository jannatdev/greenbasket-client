"use client";

import Link from "next/link";
import { LogOut, ShoppingBasket } from "lucide-react";
import { useTranslations } from "next-intl";

import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { useAuth } from "@/contexts/auth-context";
import { ROLE_LABELS, type DashboardNav } from "@/lib/dashboard-nav";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

interface DashboardSidebarProps {
  nav: DashboardNav;
}

/**
 * Brand, role navigation, user profile section and a logout item
 * (UI only — session handling arrives with the auth phase).
 */
export function DashboardSidebar({ nav }: DashboardSidebarProps) {
  const { user, signOut } = useAuth();
  const t = useTranslations("dashboard");
  // The sidebar slug `customer` maps to the stored role `normal-user`.
  const roleKey = nav.slug === "customer" ? "normal-user" : nav.slug;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link
          href={nav.rootHref}
          aria-label={t("sidebar.homeDashboardAria", {
            role: t(`roles.${roleKey}`),
          })}
          className="flex items-center gap-2.5 rounded-md p-2 outline-none hover:bg-sidebar-accent focus-visible:ring-2"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShoppingBasket aria-hidden="true" className="size-4.5" />
          </span>
          <span className="truncate text-base font-extrabold tracking-tight group-data-[collapsible=icon]:hidden">
            Green<span className="text-primary">Basket</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("sidebar.menu")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarNav items={nav.items} />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href={`${nav.rootHref}/profile`} />}
              tooltip={t("actions.profile")}
              className="h-auto gap-2.5 p-2"
            >
              <Avatar size="sm">
                <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                  {user ? initialsOf(user.name) : "GB"}
                </AvatarFallback>
              </Avatar>
              <span className="flex min-w-0 flex-1 flex-col items-start group-data-[collapsible=icon]:hidden">
                {user ? (
                  <>
                    <span className="w-full truncate text-sm font-medium">
                      {user.name}
                    </span>
                    <span className="w-full truncate text-xs text-muted-foreground">
                      {t(`roles.${user.role}`)}
                    </span>
                  </>
                ) : (
                  <>
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="mt-1 h-3 w-16" />
                  </>
                )}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={t("actions.logout")}
              onClick={() => void signOut()}
              className="text-muted-foreground hover:text-destructive data-active:text-destructive"
            >
              <LogOut aria-hidden="true" />
              <span>{t("actions.logout")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
