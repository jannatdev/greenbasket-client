"use client";

import { useEffect, useMemo, useState } from "react";
import { Receipt, RefreshCw, Search } from "lucide-react";

import {
  DataTable,
  DataTableCard,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { TableSkeleton } from "@/components/dashboard/skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type PaymentRecord,
  fetchPayments,
  PaymentApiError,
} from "@/lib/api/payment";

type TransactionStatus = PaymentRecord["status"];

interface TransactionRow {
  /** Full ids used by the search box. */
  search: string;
  transactionId: string;
  orderId: string;
  amount: string;
  method: string;
  status: TransactionStatus;
  date: string;
}

const STATUS_ITEMS: Record<string, string> = {
  all: "All statuses",
  paid: "Paid",
  pending: "Pending",
  failed: "Failed",
  cancelled: "Cancelled",
};

const METHOD_LABELS: Record<PaymentRecord["method"], string> = {
  stripe: "Stripe",
  cod: "Cash on delivery",
};

const STATUS_LABELS: Record<TransactionStatus, string> = {
  paid: "Paid",
  pending: "Pending",
  failed: "Failed",
  cancelled: "Cancelled",
};

/** Shortens `pi_3Pxyz…` / Mongo ids so the table stays readable. */
const shortId = (value: string): string =>
  value.length > 18 ? `${value.slice(0, 14)}…` : value;

const toRow = (payment: PaymentRecord): TransactionRow => ({
  search: [payment.id, payment.transactionId, payment.orderId]
    .filter(Boolean)
    .join(" ")
    .toLowerCase(),
  transactionId: payment.transactionId ?? payment.id,
  orderId: payment.orderId,
  amount: `$${payment.amount.toFixed(2)}`,
  method: METHOD_LABELS[payment.method] ?? payment.method,
  status: payment.status,
  date: new Date(payment.createdAt).toLocaleString(),
});

const TRANSACTION_COLUMNS = [
  {
    key: "transaction",
    header: "Transaction",
    cell: (row: TransactionRow) => (
      <span className="font-medium" title={row.transactionId}>
        {shortId(row.transactionId)}
      </span>
    ),
  },
  {
    key: "order",
    header: "Order",
    cell: (row: TransactionRow) => (
      <span title={row.orderId}>{shortId(row.orderId)}</span>
    ),
  },
  { key: "amount", header: "Amount", cell: (row: TransactionRow) => row.amount },
  { key: "method", header: "Method", cell: (row: TransactionRow) => row.method },
  {
    key: "status",
    header: "Status",
    cell: (row: TransactionRow) => (
      <Badge
        variant={
          row.status === "paid"
            ? "secondary"
            : row.status === "failed" || row.status === "cancelled"
              ? "destructive"
              : "outline"
        }
      >
        {STATUS_LABELS[row.status]}
      </Badge>
    ),
  },
  { key: "date", header: "Date", cell: (row: TransactionRow) => row.date },
];

export default function AdminTransactionsPage() {
  const [payments, setPayments] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | TransactionStatus>("all");
  /** Bumped by the retry button to re-run the fetch below. */
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    // The first await runs before any setState, so the effect body itself
    // stays free of synchronous state updates.
    void (async () => {
      try {
        const records = await fetchPayments();
        if (cancelled) return;
        setPayments(records.map(toRow));
        setError(null);
      } catch (caught) {
        if (cancelled) return;
        setPayments([]);
        setError(
          caught instanceof PaymentApiError
            ? caught.message
            : "Transactions could not be loaded. Please try again.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const retry = () => {
    setLoading(true);
    setReloadToken((token) => token + 1);
  };

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return payments.filter(
      (row) =>
        (status === "all" || row.status === status) &&
        (needle.length === 0 || row.search.includes(needle)),
    );
  }, [payments, query, status]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Transactions"
        description="Payment records for every order processed through GreenBasket."
      />

      <DataTableCard
        title="All transactions"
        description="Stripe checkouts recorded by the backend after verification."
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
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <Select
            items={STATUS_ITEMS}
            value={status}
            onValueChange={(value) =>
              setStatus((value as "all" | TransactionStatus) ?? "all")
            }
          >
            <SelectTrigger
              aria-label="Filter by status"
              className="w-full sm:w-44"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_ITEMS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <TableSkeleton rows={5} columns={6} />
        ) : (
          <DataTable
            columns={TRANSACTION_COLUMNS}
            rows={rows}
            rowKey={(row) => `${row.transactionId}-${row.orderId}`}
            className="min-w-[52rem]"
            empty={{
              icon: Receipt,
              title: error
                ? "Transactions could not be loaded"
                : "No transactions found",
              description:
                error ??
                "Verified payments will appear here once customers start checking out.",
              action: error ? (
                <Button type="button" variant="outline" onClick={retry}>
                  <RefreshCw aria-hidden="true" className="size-4" />
                  Try again
                </Button>
              ) : undefined,
            }}
          />
        )}
      </DataTableCard>
    </div>
  );
}
