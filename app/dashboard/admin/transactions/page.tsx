"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Receipt, Search } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  fetchAdminTransactions,
  type AdminTransaction,
  type AdminTransactionList,
} from "@/lib/api/admin";
import {
  DataTable,
  DataTableCard,
  type DataTableColumn,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { TableSkeleton } from "@/components/dashboard/skeletons";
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

type StatusFilter =
  | "all"
  | "paid"
  | "unpaid"
  | "failed"
  | "cancelled";

/** Badge colours per payment status. */
const STATUS_BADGE: Record<AdminTransaction["status"], string> = {
  paid: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
  pending: "border-border bg-muted text-muted-foreground",
  failed: "border-destructive/30 bg-destructive/10 text-destructive",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

/** Amounts are stored in the payment's own currency (see payments schema). */
const formatAmount = (amount: number, currency: string): string =>
  currency.toLowerCase() === "bdt"
    ? `৳${amount.toFixed(2)}`
    : `$${amount.toFixed(2)}`;

/** Payment date cell, e.g. "18 Dec 2026, 14:05". */
const formatDate = (value: string): string =>
  new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Shortens long ids so the table stays readable (full value on hover). */
const shortId = (value: string): string =>
  value.length > 18 ? `${value.slice(0, 14)}…` : value;

const PAGE_SIZE = 10;

/**
 * Manage Transactions — rows are loaded from
 * `GET /api/v1/admin/transactions` with the status filter, search and
 * pagination applied server-side (never filtered only in the browser).
 */
export default function AdminTransactionsPage() {
  const t = useTranslations("admin");
  const [result, setResult] = useState<AdminTransactionList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Bumped by the retry button to re-run the fetch below. */
  const [refreshKey, setRefreshKey] = useState(0);

  /**
   * Payment status filter options. The backend accepts `unpaid` as an
   * alias of the payment schema's `pending` value, so the admin wording
   * (Paid / Unpaid / Failed / Cancelled) maps onto real payment records.
   */
  const statusItems: Record<string, string> = {
    all: t("transactions.statuses.all"),
    paid: t("transactions.statuses.paid"),
    unpaid: t("transactions.statuses.unpaid"),
    failed: t("transactions.statuses.failed"),
    cancelled: t("transactions.statuses.cancelled"),
  };

  const statusLabels: Record<AdminTransaction["status"], string> = {
  paid: statusItems.paid,
  pending: statusItems.unpaid,
  failed: statusItems.failed,
  cancelled: statusItems.cancelled,
};

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  // Debounce the search box so typing does not fire a request per
  // keystroke; a new term also restarts from the first page.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await fetchAdminTransactions({
          status: status === "all" ? undefined : status,
          search: debouncedSearch || undefined,
          page,
          limit: PAGE_SIZE,
        });
        if (cancelled) return;
        setResult(data);
        setError(null);
      } catch (caught) {
        if (cancelled) return;
        setResult(null);
        setError(
          caught instanceof Error
            ? caught.message
            : t("transactions.errorMessage"),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, status, page, refreshKey]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((key) => key + 1);
  };

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatus("all");
  };

  const hasFilters = debouncedSearch.length > 0 || status !== "all";
  const rows = useMemo(() => result?.items ?? [], [result]);
  const totalPages = result?.totalPages ?? 1;
  const total = result?.total ?? 0;

  const columns: DataTableColumn<AdminTransaction>[] = useMemo(
    () => [
      /** Badge label shown to the admin (`pending` == unpaid record). */
      {
        key: "transaction",
        header: t("transactions.columns.transaction"),
        className: "min-w-52",
        cell: (transaction) => (
          <span
            className="font-medium"
            title={transaction.transactionId}
          >
            {shortId(transaction.transactionId)}
          </span>
        ),
      },
      {
        key: "order",
        header: "Order Number",
        cell: (transaction) => (
          <span className="tabular-nums">{transaction.orderNumber}</span>
        ),
      },
      {
        key: "customer",
        header: "Customer",
        className: "min-w-48",
        cell: (transaction) => (
          <div className="flex flex-col">
            <span className="font-medium">{transaction.customerName}</span>
            {transaction.customerEmail ? (
              <span className="text-xs text-muted-foreground">
                {transaction.customerEmail}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        key: "amount",
        header: "Amount",
        cell: (transaction) => (
          <span className="font-medium tabular-nums">
            {formatAmount(transaction.amount, transaction.currency)}
          </span>
        ),
      },
      {
        key: "status",
        header: "Payment Status",
        cell: (transaction) => (
          <Badge
            variant="outline"
            className={STATUS_BADGE[transaction.status]}
          >
           {statusLabels[transaction.status]}
          </Badge>
        ),
      },
      {
        key: "date",
        header: "Payment Date",
        cell: (transaction) => (
          <span className="whitespace-nowrap text-sm">
            {formatDate(transaction.paymentDate)}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Transactions"
        description="Payment records for every order processed through GreenBasket."
      />

      <DataTableCard
        title="All transactions"
        description="Payments recorded by the backend after verification, newest first."
      >
        <div className="flex flex-col gap-3 pt-1 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder="Search transaction or order ID"
              aria-label="Search transactions"
              className="pl-8"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            items={statusItems}
            value={status}
            onValueChange={(value) => {
              // New filter always restarts from the first page.
              setStatus((value as StatusFilter) ?? "all");
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by status" className="w-full sm:w-48">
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

        {loading ? (
          <TableSkeleton rows={5} columns={6} />
        ) : error ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <AlertTriangle
              aria-hidden="true"
              className="size-8 text-destructive"
            />
            <div className="grid gap-1">
              <p className="font-medium">Could not load transactions</p>
              <p className="max-w-md text-sm text-muted-foreground">{error}</p>
            </div>
            <button
              type="button"
              onClick={retry}
              className={buttonVariants({ variant: "outline" })}
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={rows}
              rowKey={(transaction) => transaction.id}
              className="min-w-[60rem]"
              empty={{
                icon: Receipt,
                title: hasFilters
                  ? "No transactions found"
                  : "No transactions yet",
                description: hasFilters
                  ? "No payment matches the current search or status filter."
                  : "Verified payments will appear here once customers start checking out.",
                action: hasFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </Button>
                ) : undefined,
              }}
            />

            {totalPages > 1 ? (
              <div className="flex flex-col items-center justify-between gap-3 pt-4 sm:flex-row">
                <p className="text-sm text-muted-foreground">
                  Showing page {page} of {totalPages} · {total} transaction
                  {total === 1 ? "" : "s"}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((current) => Math.min(totalPages, current + 1))
                    }
                  >
                    Next
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </DataTableCard>
    </div>
  );
}
