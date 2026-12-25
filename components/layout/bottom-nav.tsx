"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Menu } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { getNavLinks } from "@/lib/nav-links";
import { CategoriesMenu } from "@/components/layout/categories-menu";
import { SheetTrigger } from "@/components/ui/sheet";

function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Level 3: green primary navigation bar. */
export function BottomNav() {
  const { user } = useAuth();
  const pathname = usePathname();
  const t = useTranslations("nav");
  const links = getNavLinks(user);

  return (
    <nav
      aria-label={t("bottomNav.ariaLabel")}
      className="bg-primary text-primary-foreground"
    >
      <div className="relative mx-auto flex h-12 w-full max-w-[1200px] items-center px-4">
        <div className="absolute inset-y-0 left-4 flex items-center gap-1">
          <CategoriesMenu />
          <SheetTrigger
            aria-label={t("bottomNav.menuLabel")}
            className="flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors hover:bg-white/10 lg:hidden"
          >
            <Menu aria-hidden="true" className="size-4" />
            {t("bottomNav.menu")}
          </SheetTrigger>
        </div>

        <ul className="mx-auto hidden items-center gap-1 lg:flex">
          {links.map((link) => {
            const active = isActivePath(pathname, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-white/15"
                      : "hover:bg-white/10"
                  }`}
                >
                  {t(`links.${link.key}`)}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
