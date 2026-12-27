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
import { useTranslations } from "next-intl";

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
  const t = useTranslations("admin");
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
            : t("overview.errorMessage"),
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
        title={t("overview.title")}
        description={t("overview.description")}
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
            {t("overview.refresh")}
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
            <p className="font-medium">{t("overview.errorTitle")}</p>
            <p className="max-w-md text-sm text-muted-foreground">{error}</p>
          </div>
          <button
            type="button"
            onClick={refresh}
            className={buttonVariants({ variant: "outline" })}
          >
            {t("common.tryAgain")}
          </button>
        </div>
      ) : stats ? (
        <StatGrid columns={4}>
          <StatCard
            label={t("overview.stats.totalCustomers")}
            value={formatCount(stats.totalCustomers)}
            icon={Users}
          />
          <StatCard
            label={t("overview.stats.totalStoreManagers")}
            value={formatCount(stats.totalStoreManagers)}
            icon={UserCog}
          />
          <StatCard
            label={t("overview.stats.totalStores")}
            value={formatCount(stats.totalStores)}
            icon={Store}
          />
          <StatCard
            label={t("overview.stats.totalProducts")}
            value={formatCount(stats.totalProducts)}
            icon={Boxes}
          />
          <StatCard
            label={t("overview.stats.totalOrders")}
            value={formatCount(stats.totalOrders)}
            icon={Package}
          />
          <StatCard
            label={t("overview.stats.pendingOrders")}
            value={formatCount(stats.pendingOrders)}
            icon={Clock}
          />
          <StatCard
            label={t("overview.stats.deliveredOrders")}
            value={formatCount(stats.deliveredOrders)}
            icon={BadgeCheck}
          />
          <StatCard
            label={t("overview.stats.totalRevenue")}
            value={formatBDT(stats.totalRevenue)}
            icon={DollarSign}
            hint={t("overview.stats.revenueHint")}
          />
        </StatGrid>
      ) : null}
    </div>
  );
}
