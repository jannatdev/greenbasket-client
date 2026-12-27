"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronDown, LogOut, User } from "lucide-react";
import { useMessages, useTranslations } from "next-intl";

import { useAuth } from "@/contexts/auth-context";
import {
  prettifySegment,
  ROLE_LABELS,
  type DashboardNav,
} from "@/lib/dashboard-nav";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { SidebarTrigger } from "@/components/ui/sidebar";

interface Crumb {
  label: string;
  href?: string;
}

/**
 * Breadcrumb trail for the current dashboard page. Always starts with a
 * "Home" link back to the public site; unknown segments fall back to a
 * prettified label so deep links still render correctly.
 */
function useCrumbs(nav: DashboardNav): Crumb[] {
  const pathname = usePathname();
  const t = useTranslations("dashboard");
  const messages = useMessages();
  const navItems = messages.dashboard.navItems as Record<string, string>;

  /** Leading crumb — returns the user to the public home page. */
  const homeCrumb: Crumb = { label: t("breadcrumbs.home"), href: "/" };

  if (pathname === nav.rootHref) {
    return [homeCrumb, { label: t("navItems.overview") }];
  }

  const crumbs: Crumb[] = [
    homeCrumb,
    { label: t("breadcrumbs.dashboard"), href: nav.rootHref },
  ];
  const suffix = pathname.slice(nav.rootHref.length).split("/").filter(Boolean);

  suffix.forEach((segment, index) => {
    const href = `${nav.rootHref}/${suffix.slice(0, index + 1).join("/")}`;
    const item = nav.items.find((navItem) => navItem.href === href);
    const isLast = index === suffix.length - 1;

    crumbs.push({
      label: item
        ? t(`navItems.${item.labelKey}`)
        : (navItems[segment] ?? prettifySegment(segment)),
      href: isLast ? undefined : href,
    });
  });

  return crumbs;
}

function Breadcrumbs({ nav }: { nav: DashboardNav }) {
  const crumbs = useCrumbs(nav);

  return (
    <Breadcrumb>
      <BreadcrumbList className="gap-1.5">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;

          return (
            <Fragment key={crumb.label}>
              {index > 0 ? <BreadcrumbSeparator /> : null}
              <BreadcrumbItem>
                {crumb.href && !isLast ? (
                  <BreadcrumbLink
                    render={<Link href={crumb.href} />}
                    className="text-muted-foreground"
                  >
                    {crumb.label}
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="font-medium">
                    {crumb.label}
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/** Bell with a dropdown containing a UI-only empty state. */
function NotificationMenu() {
  const t = useTranslations("dashboard");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("notifications.label")}
        className="relative flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Bell aria-hidden="true" className="size-4.5" />
        <span
          aria-hidden="true"
          className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-background"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="flex items-center justify-between text-foreground">
          {t("notifications.label")}
          <Badge variant="secondary">{t("notifications.new")}</Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="flex flex-col items-center gap-1.5 px-4 py-7 text-center">
          <Bell aria-hidden="true" className="size-5 text-muted-foreground" />
          <p className="text-sm font-medium">{t("notifications.emptyTitle")}</p>
          <p className="text-xs text-muted-foreground">
            {t("notifications.emptyDescription")}
          </p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** Avatar dropdown with Profile (link) and Log out (UI only). */
function UserMenu({ nav }: { nav: DashboardNav }) {
  const { user, signOut } = useAuth();
  const t = useTranslations("dashboard");

  if (!user) {
    return (
      <div className="flex items-center gap-2" aria-hidden="true">
        <Skeleton className="size-6 rounded-full" />
        <Skeleton className="hidden h-4 w-24 md:block" />
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("userMenu.openAria")}
        className="flex max-w-44 items-center gap-2 rounded-full py-1 pr-2 pl-1 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Avatar size="sm">
          <AvatarFallback className="bg-primary/10 font-semibold text-primary">
            {initialsOf(user.name)}
          </AvatarFallback>
        </Avatar>
        <span className="hidden min-w-0 flex-col items-start md:flex">
          <span className="max-w-28 truncate text-sm font-medium leading-tight">
            {user.name}
          </span>
          <span className="max-w-28 truncate text-xs leading-tight text-muted-foreground">
            {t(`roles.${user.role}`)}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-3.5 shrink-0 text-muted-foreground"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-foreground">
          {user.name}
          <span className="block font-normal text-muted-foreground">
            {t(`roles.${user.role}`)}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          render={<Link href={`${nav.rootHref}/profile`} />}
          className="gap-2"
        >
          <User aria-hidden="true" />
          {t("actions.profile")}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={() => void signOut()}
          className="gap-2"
        >
          <LogOut aria-hidden="true" />
          {t("actions.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface DashboardHeaderProps {
  nav: DashboardNav;
}

/** Sticky top bar: sidebar toggle, breadcrumbs, notifications, user menu. */
export function DashboardHeader({ nav }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur md:gap-3 md:px-6">
      <SidebarTrigger className="shrink-0" />
      <div
        role="presentation"
        className="hidden h-5 w-px bg-border md:block"
      />
      <div className="min-w-0 flex-1">
        <Breadcrumbs nav={nav} />
      </div>
      <NotificationMenu />
      <UserMenu nav={nav} />
    </header>
  );
}
