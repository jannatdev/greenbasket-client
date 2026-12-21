"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Boxes,
  Clock,
  DollarSign,
  Package,
  RefreshCw,
  Store,
  UserCog,
  Users,
} from "lucide-react";

import {
  fetchDashboardOverview,
  formatBDT,
  type DashboardOverviewStats,
} from "@/lib/api/admin";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCardsSkeleton } from "@/components/dashboard/skeletons";
import { StatCard, StatGrid } from "@/components/dashboard/stat-card";
import { Button, buttonVariants } from "@/components/ui/button";

/** Whole numbers without decimals, thousands separated. */
const formatCount = (value: number): string => value.toLocaleString("en-US");

/**
 * Admin Overview — all eight statistics come from
 * `GET /api/v1/dashboard/overview` (MongoDB aggregation pipelines), so
 * every value reflects the live database and refreshes with the page.
 */
export default function AdminOverviewPage() {
  const [stats, setStats] = useState<DashboardOverviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Bumped by the refresh/retry buttons to re-run the fetch below. */
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await fetchDashboardOverview();
        if (cancelled) return;
        setStats(data);
        setError(null);
      } catch (caught) {
        if (cancelled) return;
        setStats(null);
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
        title="Admin Overview"
        description="Platform-wide statistics for users, stores, orders and revenue."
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
        <StatCardsSkeleton count={8} />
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
        <StatGrid columns={4}>
          <StatCard
            label="Total customers"
            value={formatCount(stats.totalCustomers)}
            icon={Users}
          />
          <StatCard
            label="Total store managers"
            value={formatCount(stats.totalStoreManagers)}
            icon={UserCog}
          />
          <StatCard
            label="Total stores"
            value={formatCount(stats.totalStores)}
            icon={Store}
          />
          <StatCard
            label="Total products"
            value={formatCount(stats.totalProducts)}
            icon={Boxes}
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
            label="Delivered orders"
            value={formatCount(stats.deliveredOrders)}
            icon={BadgeCheck}
          />
          <StatCard
            label="Total revenue"
            value={formatBDT(stats.totalRevenue)}
            icon={DollarSign}
            hint="Successful payments only"
          />
        </StatGrid>
      ) : null}
    </div>
  );
}
