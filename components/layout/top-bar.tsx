"use client";

import { Leaf } from "lucide-react";
import { useTranslations } from "next-intl";

import { useAuth } from "@/contexts/auth-context";

/** One repetition of the announcement text (items + the `|` divider). */
function TickerUnit({ items }: { items: string[] }) {
  return (
    <>
      {items.map((item) => (
        <span key={item} className="px-4">
          {item}
        </span>
      ))}
      <span aria-hidden="true" className="pr-4 text-border">
        |
      </span>
    </>
  );
}

function TickerGroup({ items }: { items: string[] }) {
  return (
    <div aria-hidden="true" className="flex shrink-0 items-center">
      <TickerUnit items={items} />
      <TickerUnit items={items} />
      <TickerUnit items={items} />
    </div>
  );
}

/** Level 1: thin ticker bar above the main header. */
export function TopBar() {
  const { user } = useAuth();
  const t = useTranslations("nav");

  /**
   * Announcements that scroll across the utility bar. Rendered twice in a
   * row so the -50% keyframe loop is seamless.
   */
  const tickerItems = [t("topBar.ticker1"), t("topBar.ticker2")];

  return (
    <div className="border-b border-dashed border-border bg-background text-xs text-muted-foreground">
      <div className="mx-auto flex h-9 w-full max-w-[1200px] items-center gap-4 px-4">
        {/* Marquee announcement (static text for screen readers). */}
        <div className="min-w-0 flex-1 overflow-hidden">
          <p className="sr-only">
            {tickerItems.join(". ")}
          </p>
          <div className="flex w-max animate-ticker">
            <TickerGroup items={tickerItems} />
            <TickerGroup items={tickerItems} />
          </div>
        </div>

        {user ? (
          <p className="hidden shrink-0 sm:block">
            {t("topBar.welcomePrefix")}{" "}
            <span className="font-medium text-foreground">{user.name}</span>
          </p>
        ) : (
          <p className="hidden shrink-0 items-center gap-1.5 sm:flex">
            <Leaf aria-hidden="true" className="size-3.5 text-primary" />
            {t("topBar.tagline")}
          </p>
        )}
      </div>
    </div>
  );
}
