"use client";

import { Fragment } from "react";
import Link from "next/link";
import { Leaf } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { getUtilityLinks } from "@/lib/nav-links";

/** Level 1: thin utility bar above the main header. */
export function TopBar() {
  const { user } = useAuth();
  const links = getUtilityLinks(user);

  return (
    <div className="border-b border-dashed border-border bg-background text-xs text-muted-foreground">
      <div className="mx-auto flex h-9 w-full max-w-[1200px] items-center justify-between gap-4 px-4">
        <nav aria-label="Utility links" className="flex min-w-0 items-center gap-2 sm:gap-3">
          {links.map((link, index) => (
            <Fragment key={link.href}>
              {index > 0 ? (
                <span aria-hidden="true" className="text-border">
                  •
                </span>
              ) : null}
              <Link
                href={link.href}
                className="truncate transition-colors hover:text-primary"
              >
                {link.label}
              </Link>
            </Fragment>
          ))}
        </nav>

        {user ? (
          <p className="hidden shrink-0 sm:block">
            Welcome, <span className="font-medium text-foreground">{user.name}</span>
          </p>
        ) : (
          <p className="hidden shrink-0 items-center gap-1.5 sm:flex">
            <Leaf aria-hidden="true" className="size-3.5 text-primary" />
            Farm-fresh groceries, delivered daily
          </p>
        )}
      </div>
    </div>
  );
}
