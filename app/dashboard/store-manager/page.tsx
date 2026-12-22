"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Boxes,
  Clock,
  DollarSign,
  Package,
  RefreshCw,
} from "lucide-react";

import {
  fetchManagerOverview,
  fetchRecentStoreOrders,
  type DashboardRecentOrder,
  type ManagerOverviewStats,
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
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-600",
  confirmed: "border-sky-500/30 bg-sky-500/10 text-sky-600",
  processing: "border-indigo-500/30 bg-indigo-500/10 text-indigo-600",
  "ready-for-delivery": "border-violet-500/30 bg-violet-500/10 text-violet-600",
  "out-for-delivery": "border-blue-500/30 bg-blue-500/10 text-blue-600",
  delivered: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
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
    key: "customer",
    header: "Customer",
    cell: (order) => (
      <span className="text-sm">{order.customerName ?? "—"}</span>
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
 * Store Overview — all eight statistics and the recent-orders table come
 * from `GET /api/v1/dashboard/manager[/recent-orders]`, i.e. MongoDB
 * aggregation pipelines scoped to the manager's assigned store. Every
 * value reflects the live database and refreshes with the page.
 */
export default function ManagerOverviewPage() {
  const [stats, setStats] = useState<ManagerOverviewStats | null>(null);
  const [orders, setOrders] = useState<DashboardRecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Bumped by the refresh/retry buttons to re-run the fetch below. */
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const [nextStats, nextOrders] = await Promise.all([
          fetchManagerOverview(),
          fetchRecentStoreOrders(),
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
  }, [refreshKey]);

  const refresh = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Store Overview"
        description="Inventory and order statistics for your assigned store."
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
          <StatCardsSkeleton count={8} />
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
              label="Total products"
              value={formatCount(stats.totalProducts)}
              icon={Boxes}
            />
            <StatCard
              label="Available products"
              value={formatCount(stats.availableProducts)}
              icon={BadgeCheck}
            />
            <StatCard
              label="Low-stock products"
              value={formatCount(stats.lowStockProducts)}
              icon={AlertTriangle}
              hint="At or below the stock threshold"
            />
            <StatCard
              label="Out-of-stock"
              value={formatCount(stats.outOfStockProducts)}
              icon={Ban}
            />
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
              label="Total sales"
              value={formatPrice(stats.totalSales)}
              icon={DollarSign}
              hint="Paid or delivered · goods only"
            />
          </StatGrid>

          <DataTableCard
            title="Recent orders"
            description="Latest orders placed at your store."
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
                  "Orders for your store will appear here as customers start checking out.",
              }}
            />
          </DataTableCard>
        </>
      ) : null}
    </div>
  );
}
