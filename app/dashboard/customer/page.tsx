"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Clock,
  Package,
  RefreshCw,
  Store,
} from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import {
  fetchCustomerOverview,
  fetchRecentCustomerOrders,
  type CustomerOverviewStats,
  type DashboardRecentOrder,
} from "@/lib/api/dashboard";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/api/orders";
import { formatPrice } from "@/lib/product-format";
import {
  DataTable,
  DataTableCard,
  type DataTableColumn,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCardsSkeleton, TableSkeleton } from "@/components/dashboard/skeletons";
import { StatCard, StatGrid } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";

/** Badge colours per fulfillment status (same palette as the Orders page). */
const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "border-[#f9a825]/40 bg-[#f9a825]/15 text-foreground",
  confirmed: "border-border bg-muted text-foreground",
  processing: "border-secondary/60 bg-secondary/20 text-secondary-foreground",
  "ready-for-delivery": "border-primary/30 bg-accent text-accent-foreground",
  "out-for-delivery": "border-primary/40 bg-primary/15 text-primary",
  delivered: "border-transparent bg-primary text-primary-foreground",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

/** Whole numbers without decimals, thousands separated. */
const formatCount = (value: number): string => value.toLocaleString("en-US");

/** Date + time cell, e.g. "18 Dec 26, 14:05". */
const formatDate = (value: string): string =>
  new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

const COLUMNS: DataTableColumn<DashboardRecentOrder>[] = [
  {
    key: "order",
    header: "Order",
    cell: (order) => (
      <span className="font-semibold tabular-nums">{order.orderNumber}</span>
    ),
  },
  {
    key: "store",
    header: "Store",
    className: "min-w-36",
    cell: (order) => (
      <span className="inline-flex items-center gap-1.5 text-sm">
        <Store aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
        <span className="truncate">{order.storeName ?? "—"}</span>
      </span>
    ),
  },
  {
    key: "items",
    header: "Items",
    cell: (order) => (
      <span className="text-sm whitespace-nowrap text-muted-foreground">
        {order.quantity} unit{order.quantity === 1 ? "" : "s"}
        {order.itemCount > 1 ? ` · ${order.itemCount} products` : ""}
      </span>
    ),
  },
  {
    key: "amount",
    header: "Amount",
    cell: (order) => (
      <span className="font-semibold tabular-nums">
        {formatPrice(order.totalAmount)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    cell: (order) => (
      <Badge variant="outline" className={STATUS_BADGE[order.status]}>
        {ORDER_STATUS_LABELS[order.status] ?? order.status}
      </Badge>
    ),
  },
  {
    key: "date",
    header: "Date",
    cell: (order) => (
      <span className="text-xs whitespace-nowrap text-muted-foreground">
        {formatDate(order.createdAt)}
      </span>
    ),
  },
];

/**
 * Customer Overview — all four statistics and the recent-orders table
 * come from `GET /api/v1/dashboard/customer[/recent-orders]`, i.e.
 * MongoDB aggregation pipelines filtered by the authenticated
 * customer's user id. Nothing is counted in the browser.
 */
export default function CustomerOverviewPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [stats, setStats] = useState<CustomerOverviewStats | null>(null);
  const [orders, setOrders] = useState<DashboardRecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Bumped by the refresh/retry buttons to re-run the fetch below. */
  const [refreshKey, setRefreshKey] = useState(0);

  // Protected page: anonymous visitors go to login and come back here.
  useEffect(() => {
    if (isPending || user) return;
    router.replace(loginUrlFor("/dashboard/customer"));
  }, [isPending, user, router]);

  useEffect(() => {
    if (isPending || !user || user.role !== "normal-user") return;
    let cancelled = false;

    void (async () => {
      try {
        const [nextStats, nextOrders] = await Promise.all([
          fetchCustomerOverview(),
          fetchRecentCustomerOrders(),
        ]);
        if (cancelled) return;
        setStats(nextStats);
        setOrders(nextOrders);
        setError(null);
      } catch (caught) {
        if (cancelled) return;
        setStats(null);
        setOrders([]);
        setError(
          caught instanceof Error
            ? caught.message
            : "Dashboard statistics could not be loaded.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isPending, user, refreshKey]);

  const refresh = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  if (isPending || !user || user.role !== "normal-user") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Welcome back"
          description="A quick look at your orders and shopping activity."
        />
        <StatCardsSkeleton count={4} />
        <TableSkeleton rows={5} columns={6} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Welcome back"
        description="A quick look at your orders and shopping activity."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw
              aria-hidden="true"
              className={loading ? "size-4 animate-spin" : "size-4"}
            />
            Refresh
          </Button>
        }
      />

      {loading ? (
        <>
          <StatCardsSkeleton count={4} />
          <TableSkeleton rows={5} columns={6} />
        </>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-muted/20 py-12 text-center">
          <AlertTriangle
            aria-hidden="true"
            className="size-8 text-destructive"
          />
          <div className="grid gap-1">
            <p className="font-medium">Could not load dashboard statistics</p>
            <p className="max-w-md text-sm text-muted-foreground">{error}</p>
          </div>
          <button
            type="button"
            onClick={refresh}
            className={buttonVariants({ variant: "outline" })}
          >
            Try again
          </button>
        </div>
      ) : stats ? (
        <>
          <StatGrid columns={4}>
            <StatCard
              label="Total orders"
              value={formatCount(stats.totalOrders)}
              icon={Package}
            />
            <StatCard
              label="Pending orders"
              value={formatCount(stats.pendingOrders)}
              icon={Clock}
            />
            <StatCard
              label="Completed orders"
              value={formatCount(stats.completedOrders)}
              icon={BadgeCheck}
              hint="Paid or delivered"
            />
            <StatCard
              label="Cancelled orders"
              value={formatCount(stats.cancelledOrders)}
              icon={Ban}
            />
          </StatGrid>

          <DataTableCard
            title="Recent orders"
            description="Your latest orders across all stores."
          >
            <DataTable
              columns={COLUMNS}
              rows={orders}
              rowKey={(order) => order.id}
              className="min-w-[44rem]"
              empty={{
                icon: Package,
                title: "No orders yet",
                description:
                  "Your orders will appear here once you complete your first checkout.",
              }}
            />
          </DataTableCard>
        </>
      ) : null}
    </div>
  );
}
