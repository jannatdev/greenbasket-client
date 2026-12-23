"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, LayoutDashboard, RefreshCw, TriangleAlert } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { dashboardRoot } from "@/lib/dashboard-nav";
import { Button, buttonVariants } from "@/components/ui/button";

interface RootErrorProps {
  error: unknown;
  /** Re-fetches and re-renders the failed segment (Next 16 `retry`). */
  retry: () => void;
}

/**
 * Friendly fallback for unexpected errors anywhere below the root layout.
 * Renders inside the auth/cart providers, so signed-in users also get a
 * direct link back to their own dashboard.
 */
export default function RootError({ error, retry }: RootErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const { user } = useAuth();

  const message =
    error instanceof Error && error.message
      ? error.message
      : "An unexpected error occurred while loading this page.";

  return (
    <section className="mx-auto flex min-h-[60vh] w-full max-w-[1200px] flex-col items-center justify-center gap-5 px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlert aria-hidden="true" className="size-7" />
      </span>
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
          Something went wrong
        </h1>
        <p className="max-w-md text-sm text-muted-foreground md:text-base">
          We hit an unexpected problem loading this page. Nothing was lost —
          try again, or head back home.
        </p>
        <p className="max-w-md break-words rounded-lg border border-border bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
          {message}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button onClick={retry} size="lg" className="gap-2">
          <RefreshCw aria-hidden="true" />
          Try again
        </Button>
        <Link
          href="/"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          <Home aria-hidden="true" />
          Go home
        </Link>
        {user ? (
          <Link
            href={dashboardRoot(user.role)}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <LayoutDashboard aria-hidden="true" />
            Go to dashboard
          </Link>
        ) : null}
      </div>
    </section>
  );
}
