import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "cn";

interface StatCardProps {
  label: string;
  /** Static placeholder until the aggregation phase wires live data. */
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  loading?: boolean;
  className?: string;
}

/** Reusable dashboard statistic card. */
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  loading = false,
  className,
}: StatCardProps) {
  return (
    <Card
      data-slot="stat-card"
      className={cn("flex-row items-center gap-3.5", className)}
    >
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-muted-foreground">{label}</p>
        {loading ? (
          <Skeleton className="mt-1.5 h-7 w-16" />
        ) : (
          <p className="truncate text-2xl font-bold tracking-tight tabular-nums">
            {value}
          </p>
        )}
        {hint ? (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
    </Card>
  );
}

interface StatGridProps {
  children: ReactNode;
  className?: string;
  /** 2 columns on mobile by default. */
  columns?: 2 | 3 | 4;
}

const COLUMN_CLASSES: Record<NonNullable<StatGridProps["columns"]>, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

/** Responsive grid wrapper for statistic cards. */
export function StatGrid({ children, className, columns = 4 }: StatGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4",
        COLUMN_CLASSES[columns],
        className,
      )}
    >
      {children}
    </div>
  );
}
