"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ClipboardList, Loader2, Search } from "lucide-react";

import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TRANSITIONS,
  fetchStoreOrders,
  updateOrderStatus,
  type Order,
  type OrderStatus,
} from "@/lib/api/orders";
import { formatPrice } from "@/lib/product-format";
import {
  DataTable,
  DataTableCard,
  type DataTableColumn,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { TableSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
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
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";

/** Badge colours per fulfillment status (order workflow). */
const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-600",
  confirmed: "border-sky-500/30 bg-sky-500/10 text-sky-600",
  processing: "border-indigo-500/30 bg-indigo-500/10 text-indigo-600",
  "ready-for-delivery": "border-violet-500/30 bg-violet-500/10 text-violet-600",
  "out-for-delivery": "border-blue-500/30 bg-blue-500/10 text-blue-600",
  delivered: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

/** Badge colours per payment status (owned by the payment flow). */
const PAYMENT_BADGE: Record<Order["paymentStatus"], string> = {
  paid: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
  unpaid: "border-border bg-muted text-muted-foreground",
  failed: "border-destructive/30 bg-destructive/10 text-destructive",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

const PAYMENT_LABELS: Record<Order["paymentStatus"], string> = {
  paid: "Paid",
  unpaid: "Unpaid",
  failed: "Failed",
  cancelled: "Cancelled",
};

/** Status filter options for the toolbar. */
const STATUS_FILTER_ITEMS: Record<string, string> = {
  all: "All statuses",
  ...Object.fromEntries(
    Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => [value, label]),
  ),
};

/** `GB-` + last 8 hex chars of the id — mirrors the server's orderNumber. */
const displayOrderNumber = (order: Order): string =>
  order.orderNumber ?? `GB-${order._id.slice(-8).toUpperCase()}`;

/** Date + time cell, e.g. "18 Dec 26, 14:05". */
const formatDate = (value: string): string =>
  new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function ManagerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Order waiting for the cancel confirmation dialog.
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const next = await fetchStoreOrders();
        if (cancelled) return;
        setOrders(next);
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Orders could not be loaded.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const handleRetry = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  /** Applies a new fulfillment status (server validates the transition). */
  const applyStatus = useCallback(
    async (order: Order, next: OrderStatus) => {
      if (updatingId) return;
      setUpdatingId(order._id);
      try {
        const updated = await updateOrderStatus(order._id, next);
        setOrders((prev) =>
          prev.map((row) => (row._id === updated._id ? updated : row)),
        );
        toast.add({
          type: "success",
          title: "Order status updated",
          description: `${displayOrderNumber(order)} is now "${ORDER_STATUS_LABELS[next]}".`,
        });
      } catch (updateError) {
        toast.add({
          type: "error",
          title: "Could not update status",
          description:
            updateError instanceof Error
              ? updateError.message
              : "Please try again.",
        });
      } finally {
        setUpdatingId(null);
      }
    },
    [updatingId],
  );

  /** Status select handler — cancelling always asks for confirmation. */
  const handleStatusChange = (order: Order, value: string) => {
    if (!value || value === order.status || updatingId) return;
    const next = value as OrderStatus;
    if (next === "cancelled") {
      setCancelTarget(order);
      return;
    }
    void applyStatus(order, next);
  };

  const handleConfirmCancel = () => {
    const target = cancelTarget;
    setCancelTarget(null);
    if (target) void applyStatus(target, "cancelled");
  };

  /** Client-side narrowing on top of the server-side list. */
  const visibleOrders = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (!needle) return true;
      return (
        order.customerName.toLowerCase().includes(needle) ||
        order.customerPhone.toLowerCase().includes(needle) ||
        displayOrderNumber(order).toLowerCase().includes(needle)
      );
    });
  }, [orders, search, statusFilter]);

  const columns: DataTableColumn<Order>[] = useMemo(
    () => [
      {
        key: "order",
        header: "Order",
        cell: (order) => (
          <div className="flex flex-col">
            <span className="font-medium tabular-nums">
              {displayOrderNumber(order)}
            </span>
            <span className="text-xs text-muted-foreground capitalize">
              {order.paymentMethod === "cod" ? "Cash on delivery" : "Card"}
            </span>
          </div>
        ),
      },
      {
        key: "customer",
        header: "Customer",
        className: "min-w-40",
        cell: (order) => (
          <div className="flex flex-col">
            <span className="font-medium">{order.customerName}</span>
            <span className="text-xs text-muted-foreground">
              {order.customerPhone}
            </span>
          </div>
        ),
      },
      {
        key: "items",
        header: "Items",
        className: "min-w-52",
        cell: (order) => (
          <div className="flex flex-col gap-1.5">
            {order.items.slice(0, 2).map((item) => (
              <div key={String(item.productId)} className="flex items-center gap-2">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- external product image
                  <img
                    src={item.image}
                    alt=""
                    aria-hidden="true"
                    className="size-7 shrink-0 rounded-md border object-cover"
                  />
                ) : (
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-muted text-[10px] text-muted-foreground">
                    GB
                  </span>
                )}
                <span className="line-clamp-1 text-xs">
                  {item.name}
                  <span className="text-muted-foreground"> × {item.quantity}</span>
                </span>
              </div>
            ))}
            {order.items.length > 2 ? (
              <span className="text-xs text-muted-foreground">
                +{order.items.length - 2} more item(s)
              </span>
            ) : null}
          </div>
        ),
      },
      {
        key: "date",
        header: "Order Date",
        cell: (order) => (
          <span className="text-sm whitespace-nowrap">
            {formatDate(order.createdAt)}
          </span>
        ),
      },
      {
        key: "amount",
        header: "Total",
        cell: (order) => (
          <span className="font-medium tabular-nums">
            {formatPrice(order.totalAmount)}
          </span>
        ),
      },
      {
        key: "payment",
        header: "Payment",
        cell: (order) => (
          <Badge variant="outline" className={PAYMENT_BADGE[order.paymentStatus]}>
            {PAYMENT_LABELS[order.paymentStatus]}
          </Badge>
        ),
      },
      {
        key: "status",
        header: "Order Status",
        cell: (order) => (
          <Badge variant="outline" className={STATUS_BADGE[order.status]}>
            {ORDER_STATUS_LABELS[order.status] ?? order.status}
          </Badge>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        className: "min-w-56",
        cell: (order) => {
          const nextStatuses = ORDER_STATUS_TRANSITIONS[order.status] ?? [];
          const actionItems: Record<string, string> = Object.fromEntries(
            nextStatuses.map((status) => [status, ORDER_STATUS_LABELS[status]]),
          );
          const isUpdating = updatingId === order._id;

          return (
            <div className="flex items-center gap-2">
              <Select
                items={actionItems}
                value=""
                disabled={isUpdating || nextStatuses.length === 0}
                onValueChange={(value) => {
                  if (value) handleStatusChange(order, value);
                }}
              >
                <SelectTrigger
                  aria-label={`Update status for ${displayOrderNumber(order)}`}
                  className="h-9 w-44"
                >
                  <SelectValue
                    placeholder={
                      nextStatuses.length === 0
                        ? "No actions"
                        : "Update status…"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(actionItems).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isUpdating ? (
                <Loader2
                  aria-hidden="true"
                  className="size-4 shrink-0 animate-spin text-primary"
                />
              ) : null}
            </div>
          );
        },
      },
    ],
    // handleStatusChange depends on applyStatus/updatingId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [updatingId, applyStatus],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Orders"
        description="Track and update orders placed at your store."
      />

      <DataTableCard
        title="All orders"
        description="Orders assigned to your store, newest first."
      >
        <div className="flex flex-col gap-3 pt-1 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder="Search order number or customer"
              aria-label="Search orders"
              className="pl-8"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            items={STATUS_FILTER_ITEMS}
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value ?? "all")}
          >
            <SelectTrigger aria-label="Filter by status" className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_FILTER_ITEMS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <TableSkeleton rows={5} columns={8} />
        ) : error ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <AlertTriangle aria-hidden="true" className="size-8 text-destructive" />
            <div className="grid gap-1">
              <p className="font-medium">Could not load orders</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className={buttonVariants({ variant: "outline" })}
            >
              Try again
            </button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={visibleOrders}
            rowKey={(order) => order._id}
            className="min-w-[64rem]"
            empty={{
              icon: ClipboardList,
              title: search || statusFilter !== "all" ? "No orders found" : "No orders yet",
              description:
                search || statusFilter !== "all"
                  ? "Try a different search or status filter."
                  : "Orders placed at your store will show up here with their live status.",
            }}
          />
        )}
      </DataTableCard>

      {/* Confirmation before an order is cancelled. */}
      <AlertDialog
        open={cancelTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setCancelTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelTarget
                ? `${displayOrderNumber(cancelTarget)} from ${cancelTarget.customerName} (${formatPrice(cancelTarget.totalAmount)}) will be marked as cancelled. This cannot be undone.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep order</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmCancel}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Cancel order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
