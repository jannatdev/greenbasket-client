"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Search, UserCheck, UserX, Users } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  fetchStoreManagers,
  updateStoreManagerStatus,
  type AdminManager,
} from "@/lib/api/admin";
import {
  DataTable,
  DataTableCard,
  type DataTableColumn,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { TableSkeleton } from "@/components/dashboard/skeletons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";

/** Initials fallback for managers without a profile image. */
const initialsOf = (name: string): string =>
  name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";

/** Registration date cell, e.g. "18 Dec 2026". */
const formatDate = (value: string | null): string =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

/**
 * Manage Store Managers — every row comes from
 * `GET /api/v1/admin/managers` (server-side search/status filters) and
 * status changes go through `PATCH /api/v1/admin/managers/:id/status`
 * behind an AlertDialog confirmation.
 */
export default function AdminManagersPage() {
  const t = useTranslations("admin");
  const [managers, setManagers] = useState<AdminManager[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Bumped by the retry button to re-run the fetch below. */
  const [refreshKey, setRefreshKey] = useState(0);

  /** Account status filter options (mirrors the API query values). */
  const statusItems: Record<string, string> = {
    all: t("managers.statusOptions.all"),
    active: t("managers.statusOptions.active"),
    inactive: t("managers.statusOptions.inactive"),
  };

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  // Manager waiting for the activate/deactivate confirmation dialog.
  const [target, setTarget] = useState<AdminManager | null>(null);
  const [saving, setSaving] = useState(false);

  // Debounce the search box so typing does not fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await fetchStoreManagers({
          search: debouncedSearch || undefined,
          status: statusFilter,
        });
        if (cancelled) return;
        setManagers(data);
        setError(null);
      } catch (caught) {
        if (cancelled) return;
        setError(
          caught instanceof Error
            ? caught.message
            : t("managers.errorMessage"),
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, statusFilter, refreshKey]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((key) => key + 1);
  };

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("all");
  };

  const hasFilters = debouncedSearch.length > 0 || statusFilter !== "all";

  /** Applies the confirmed status change (server re-validates the id/role). */
  const confirmStatusChange = async () => {
    if (!target || saving) return;
    const manager = target;
    const nextActive = !manager.isActive;
    setSaving(true);

    try {
      const updated = await updateStoreManagerStatus(manager.id, nextActive);
      setTarget(null);
      setManagers((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row)),
      );
      // With an active status filter the row may no longer match — refetch.
      if (statusFilter !== "all") setRefreshKey((key) => key + 1);
      toast.add({
        type: "success",
        title: nextActive
          ? t("managers.toast.activated")
          : t("managers.toast.deactivated"),
        description: nextActive
          ? t("managers.toast.activatedDescription", { name: updated.name })
          : t("managers.toast.deactivatedDescription", { name: updated.name }),
      });
    } catch (caught) {
      toast.add({
        type: "error",
        title: t("managers.toast.errorTitle"),
        description:
          caught instanceof Error
            ? caught.message
            : t("managers.toast.errorMessage"),
      });
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<AdminManager>[] = useMemo(
    () => [
      {
        key: "manager",
        header: t("managers.columns.manager"),
        className: "min-w-52",
        cell: (manager) => (
          <div className="flex items-center gap-3">
            <Avatar>
              {manager.image ? (
                <AvatarImage src={manager.image} alt="" />
              ) : null}
              <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                {initialsOf(manager.name)}
              </AvatarFallback>
            </Avatar>
            <span className="font-medium">{manager.name}</span>
          </div>
        ),
      },
      {
        key: "email",
        header: t("managers.columns.email"),
        className: "min-w-52",
        cell: (manager) => (
          <span className="text-muted-foreground">{manager.email}</span>
        ),
      },
      {
        key: "store",
        header: t("managers.columns.store"),
        className: "min-w-40",
        cell: (manager) =>
          manager.storeName ? (
            <span>{manager.storeName}</span>
          ) : (
            <span className="text-muted-foreground">
              {t("managers.notAssigned")}
            </span>
          ),
      },
      {
        key: "status",
        header: t("managers.columns.status"),
        cell: (manager) => (
          <Badge
            variant="outline"
            className={
              manager.isActive
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                : "border-destructive/30 bg-destructive/10 text-destructive"
            }
          >
            {manager.isActive
              ? t("managers.statusOptions.active")
              : t("managers.statusOptions.inactive")}
          </Badge>
        ),
      },
      {
        key: "joined",
        header: t("managers.columns.joined"),
        cell: (manager) => (
          <span className="whitespace-nowrap text-sm">
            {formatDate(manager.createdAt)}
          </span>
        ),
      },
      {
        key: "actions",
        header: <span className="sr-only">{t("managers.columns.actions")}</span>,
        className: "w-32",
        cell: (manager) =>
          manager.isActive ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 text-destructive"
              onClick={() => setTarget(manager)}
            >
              <UserX aria-hidden="true" className="size-3.5" />
              {t("managers.deactivate")}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setTarget(manager)}
            >
              <UserCheck aria-hidden="true" className="size-3.5" />
              {t("managers.activate")}
            </Button>
          ),
      },
    ],
    [t],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("managers.title")}
        description={t("managers.description")}
      />

      <DataTableCard
        title={t("managers.cardTitle")}
        description={t("managers.cardDescription")}
      >
        <div className="flex flex-col gap-3 pt-1 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder={t("managers.searchPlaceholder")}
              aria-label={t("managers.searchLabel")}
              className="pl-8"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            items={statusItems}
            value={statusFilter}
            onValueChange={(value) =>
              setStatusFilter(
                (value as "all" | "active" | "inactive") ?? "all",
              )
            }
          >
            <SelectTrigger
              aria-label={t("common.filterByStatus")}
              className="w-full sm:w-40"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(statusItems).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {error && managers.length > 0 ? (
          <div className="mb-3 flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="text-destructive">{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={retry}>
              {t("managers.retry")}
            </Button>
          </div>
        ) : null}

        {loading ? (
          <TableSkeleton rows={5} columns={6} />
        ) : error && managers.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <AlertTriangle
              aria-hidden="true"
              className="size-8 text-destructive"
            />
            <div className="grid gap-1">
              <p className="font-medium">{t("managers.errorTitle")}</p>
              <p className="max-w-md text-sm text-muted-foreground">{error}</p>
            </div>
            <button
              type="button"
              onClick={retry}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("common.tryAgain")}
            </button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={managers}
            rowKey={(manager) => manager.id}
            className="min-w-[58rem]"
            empty={{
              icon: Users,
              title: hasFilters
                ? t("managers.empty.filteredTitle")
                : t("managers.empty.title"),
              description: hasFilters
                ? t("managers.empty.filteredDescription")
                : t("managers.empty.description"),
              action: hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                >
                  {t("common.clearFilters")}
                </Button>
              ) : undefined,
            }}
          />
        )}
      </DataTableCard>

      {/* Confirmation before an account is activated/deactivated. */}
      <AlertDialog
        open={target !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !saving) setTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {target?.isActive
                ? t("managers.dialog.deactivateTitle")
                : t("managers.dialog.activateTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {target
                ? target.isActive
                  ? t("managers.dialog.deactivateDescription", {
                      name: target.name,
                      email: target.email,
                    })
                  : t("managers.dialog.activateDescription", {
                      name: target.name,
                      email: target.email,
                    })
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>
              {t("managers.dialog.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                // Keep the dialog open until the API call finishes.
                event.preventDefault();
                void confirmStatusChange();
              }}
              disabled={saving}
              className={
                target?.isActive
                  ? "bg-destructive text-white hover:bg-destructive/90"
                  : undefined
              }
            >
              {saving
                ? t("managers.saving")
                : target?.isActive
                  ? t("managers.deactivate")
                  : t("managers.activate")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
