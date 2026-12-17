"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, ShoppingBasket, User } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { dashboardRoot } from "@/lib/dashboard-nav";
import { getNavLinks } from "@/lib/nav-links";
import {
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface MobileMenuProps {
  onNavigate: () => void;
}

/** Slide-in navigation menu shown on small screens. */
export function MobileMenu({ onNavigate }: MobileMenuProps) {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const links = getNavLinks(user);

  return (
    <SheetContent side="left" className="w-80 sm:max-w-xs">
      <SheetHeader className="border-b pb-4">
        <SheetTitle className="flex items-center gap-2 text-lg font-extrabold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShoppingBasket aria-hidden="true" className="size-4" />
          </span>
          Green<span className="text-primary">Basket</span>
        </SheetTitle>
        <SheetDescription className="sr-only">
          GreenBasket navigation menu
        </SheetDescription>
      </SheetHeader>

      <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-4">
        {links.map((link) => {
          const active =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? "bg-primary/10 text-primary" : "hover:bg-muted"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-1 border-t px-4 pt-4">
        <Link
          href="/profile"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
        >
          <User aria-hidden="true" className="size-4" />
          Profile
        </Link>
        <button
          type="button"
          onClick={() => {
            signOut();
            onNavigate();
          }}
          className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
        >
          <LogOut aria-hidden="true" className="size-4" />
          Log out
        </button>
        {user ? (
          <Link
            href={dashboardRoot(user.role)}
            onClick={onNavigate}
            className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
          >
            <LayoutDashboard aria-hidden="true" className="size-4" />
            Dashboard
          </Link>
        ) : null}
      </div>
    </SheetContent>
  );
}
