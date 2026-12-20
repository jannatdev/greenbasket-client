"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Loader2,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  Store,
  UserRound,
  XCircle,
} from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import { dashboardRoot } from "@/lib/dashboard-nav";
import {
  ORDER_STATUS_LABELS,
  cancelCustomerOrder,
  fetchCustomerOrders,
  OrderApiError,
  type CustomerOrder,
  type OrderStatus,
} from "@/lib/api/orders";
import { formatPrice, unitLabel } from "@/lib/product-format";
import {
  DataTable,
  DataTableCard,
  type DataTableColumn,
} from "@/components/dashboard/data-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { TableSkeleton } from "@/components/dashboard/skeletons";
import { RetryPaymentButton } from "@/components/payment/retry-payment-button";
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
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";

const PAGE_SIZE = 8;

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "border-[#f9a825]/40 bg-[#f9a825]/15 text-foreground",
  confirmed: "border-border bg-muted text-foreground",
  processing: "border-secondary/60 bg-secondary/20 text-secondary-foreground",
  "ready-for-delivery": "border-primary/30 bg-accent text-accent-foreground",
  "out-for-delivery": "border-primary/40 bg-primary/15 text-primary",
  delivered: "border-transparent bg-primary text-primary-foreground",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

const PAYMENT_BADGE: Record<CustomerOrder["paymentStatus"], string> = {
  paid: "border-primary/30 bg-primary/10 text-primary",
  unpaid: "border-[#f9a825]/40 bg-[#f9a825]/15 text-foreground",
  failed: "border-destructive/30 bg-destructive/10 text-destructive",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

const PAYMENT_LABELS: Record<CustomerOrder["paymentStatus"], string> = {
  paid: "Paid",
  unpaid: "Unpaid",
  failed: "Failed",
  cancelled: "Cancelled",
};

const STATUS_FILTER_ITEMS: Record<string, string> = {
  all: "All statuses",
  ...ORDER_STATUS_LABELS,
};

const displayOrderNumber = (order: CustomerOrder): string =>
  order.orderNumber ?? `GB-${order._id.slice(-8).toUpperCase()}`;

const formatDate = (value: string): string =>
  new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const canCancelOrder = (order: CustomerOrder): boolean =>
  order.status === "pending" && order.paymentStatus !== "paid";

const canRetryPayment = (order: CustomerOrder): boolean =>
  order.paymentMethod === "stripe" &&
  order.paymentStatus !== "paid" &&
  order.status !== "cancelled";

export default function CustomerOrdersPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [page, setPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(null);
  const [cancelTarget, setCancelTarget] = useState<CustomerOrder | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // Protected page: anonymous visitors go to login and come back here.
  useEffect(() => {
    if (isPending || user) return;
    router.replace(loginUrlFor("/dashboard/customer/orders"));
  }, [isPending, user, router]);

  useEffect(() => {
    if (isPending || !user || user.role !== "normal-user") return;
    let cancelled = false;

    void (async () => {
      try {
        const next = await fetchCustomerOrders();
        if (cancelled) return;
        setOrders(next);
        setError(null);
      } catch (caught) {
        if (cancelled) return;
        setOrders([]);
        setError(
          caught instanceof OrderApiError || caught instanceof Error
            ? caught.message
            : "Your orders could not be loaded.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isPending, user, refreshKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((key) => key + 1);
  };

  const handleConfirmCancel = useCallback(async () => {
    if (!cancelTarget || cancellingId) return;
    const target = cancelTarget;
    setCancellingId(target._id);
    setCancelTarget(null);

    try {
      const updated = await cancelCustomerOrder(target._id);
      setOrders((prev) =>
        prev.map((row) => (row._id === updated._id ? updated : row)),
      );
      setSelectedOrder((prev) => (prev?._id === updated._id ? updated : prev));
      toast.add({
        type: "success",
        title: "Order cancelled",
        description: `${displayOrderNumber(updated)} has been cancelled.`,
      });
    } catch (caught) {
      toast.add({
        type: "error",
        title: "Could not cancel order",
        description:
          caught instanceof Error
            ? caught.message
            : "Please try again in a moment.",
      });
    } finally {
      setCancellingId(null);
    }
  }, [cancelTarget, cancellingId]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (!needle) return true;
      const itemMatch = order.items.some((item) =>
        item.name.toLowerCase().includes(needle),
      );
      return (
        displayOrderNumber(order).toLowerCase().includes(needle) ||
        (order.storeName ?? "").toLowerCase().includes(needle) ||
        itemMatch
      );
    });
  }, [orders, search, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleOrders = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const columns: DataTableColumn<CustomerOrder>[] = useMemo(
    () => [
      {
        key: "order",
        header: "Order",
        cell: (order) => (
          <div className="flex flex-col">
            <span className="font-semibold tabular-nums">
              {displayOrderNumber(order)}
            </span>
            <span className="text-xs text-muted-foreground">
              {order.paymentMethod === "stripe" ? "Stripe" : "Cash on delivery"}
            </span>
          </div>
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
        key: "date",
        header: "Date",
        cell: (order) => (
          <span className="text-xs whitespace-nowrap text-muted-foreground">
            {formatDate(order.createdAt)}
          </span>
        ),
      },
      {
        key: "items",
        header: "Products",
        className: "min-w-52",
        cell: (order) => {
          const first = order.items[0];
          const totalQty = order.items.reduce(
            (sum, item) => sum + item.quantity,
            0,
          );
          return (
            <div className="flex items-center gap-2.5">
              {first?.image ? (
                <Image
                  src={first.image}
                  alt={first.name}
                  width={36}
                  height={36}
                  unoptimized
                  className="size-9 shrink-0 rounded-md border bg-muted object-contain"
                />
              ) : (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                  <Package aria-hidden="true" className="size-4" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {first?.name ?? "Order items"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {totalQty} item{totalQty === 1 ? "" : "s"}
                  {order.items.length > 1
                    ? ` · +${order.items.length - 1} more`
                    : ""}
                </p>
              </div>
            </div>
          );
        },
      },
      {
        key: "total",
        header: "Total",
        cell: (order) => (
          <span className="font-semibold tabular-nums">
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
        header: <span className="sr-only">Actions</span>,
        className: "text-right whitespace-nowrap",
        cell: (order) => {
          const cancellable = canCancelOrder(order);
          const isCancelling = cancellingId === order._id;

          return (
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setSelectedOrder(order)}
              >
                <Eye aria-hidden="true" className="size-3.5" />
                View Details
              </Button>
              {cancellable ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isCancelling}
                  onClick={() => setCancelTarget(order)}
                  className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  {isCancelling ? (
                    <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                  ) : (
                    <XCircle aria-hidden="true" className="size-3.5" />
                  )}
                  Cancel
                </Button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [cancellingId],
  );

  if (isPending || !user) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="My Orders"
          description="Track every order you have placed on GreenBasket."
        />
        <Skeleton className="h-96 w-full rounded-2xl bg-muted" />
      </div>
    );
  }

  if (user.role !== "normal-user") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="My Orders"
          description="Track every order you have placed on GreenBasket."
        />
        <EmptyState
          icon={ShieldAlert}
          title="Customers only"
          description="Only customer accounts have an order history here. Sign in with a customer account to view your orders."
          action={
            <Button render={<Link href={dashboardRoot(user.role)} />}>
              Go to my dashboard
            </Button>
          }
        />
      </div>
    );
  }

  const hasFilters = Boolean(search.trim()) || statusFilter !== "all";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Orders"
        description="Track every order you have placed on GreenBasket."
        actions={
          <Link href="/shop" className={buttonVariants({ variant: "outline" })}>
            Continue shopping
          </Link>
        }
      />

      <DataTableCard
        title="Order history"
        description={
          loading
            ? "Loading your orders…"
            : `${filtered.length} order${filtered.length === 1 ? "" : "s"} found.`
        }
      >
        <div className="flex flex-col gap-3 pt-1 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder="Search order number, store or product"
              aria-label="Search orders"
              className="pl-8"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            items={STATUS_FILTER_ITEMS}
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter((value as "all" | OrderStatus) ?? "all");
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by status"
              className="w-full sm:w-48"
            >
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
          <TableSkeleton rows={5} columns={7} />
        ) : error ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <AlertTriangle aria-hidden="true" className="size-8 text-destructive" />
            <div className="grid gap-1">
              <p className="font-medium">Could not load orders</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={handleRetry}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Try again
            </Button>
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="You haven't placed any orders yet."
            description="Once you complete checkout, your orders and delivery updates will appear here."
            action={
              <Link href="/shop" className={buttonVariants({ size: "lg" })}>
                Start Shopping
              </Link>
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block">
              <DataTable
                columns={columns}
                rows={visibleOrders}
                rowKey={(order) => order._id}
                className="min-w-[60rem]"
                empty={{
                  icon: Package,
                  title: "No matching orders",
                  description: "Try a different search term or status filter.",
                  action: hasFilters ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("all");
                        setPage(1);
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : undefined,
                }}
              />
            </div>

            {/* Mobile / tablet cards */}
            <div className="flex flex-col gap-3 lg:hidden">
              {visibleOrders.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No matching orders"
                  description="Try a different search term or status filter."
                  action={
                    hasFilters ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSearch("");
                          setStatusFilter("all");
                          setPage(1);
                        }}
                      >
                        Clear filters
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                visibleOrders.map((order) => {
                  const totalQty = order.items.reduce(
                    (sum, item) => sum + item.quantity,
                    0,
                  );
                  const cancellable = canCancelOrder(order);
                  const isCancelling = cancellingId === order._id;

                  return (
                    <Card key={order._id} className="py-4">
                      <CardContent className="flex flex-col gap-3 px-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold tabular-nums">
                              {displayOrderNumber(order)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(order.createdAt)}
                            </p>
                          </div>
                          <p className="font-bold tabular-nums">
                            {formatPrice(order.totalAmount)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Store
                              aria-hidden="true"
                              className="size-3.5 text-primary"
                            />
                            {order.storeName ?? "—"}
                          </span>
                          <span>·</span>
                          <span>
                            {totalQty} item{totalQty === 1 ? "" : "s"}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className={PAYMENT_BADGE[order.paymentStatus]}
                          >
                            {PAYMENT_LABELS[order.paymentStatus]}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={STATUS_BADGE[order.status]}
                          >
                            {ORDER_STATUS_LABELS[order.status] ?? order.status}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="flex-1 gap-1.5"
                            onClick={() => setSelectedOrder(order)}
                          >
                            <Eye aria-hidden="true" className="size-3.5" />
                            View Details
                          </Button>
                          {cancellable ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isCancelling}
                              onClick={() => setCancelTarget(order)}
                              className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              {isCancelling ? (
                                <Loader2
                                  aria-hidden="true"
                                  className="size-3.5 animate-spin"
                                />
                              ) : (
                                <XCircle aria-hidden="true" className="size-3.5" />
                              )}
                              Cancel
                            </Button>
                          ) : null}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>

            {/* Pagination */}
            {pageCount > 1 ? (
              <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4">
                <p className="text-xs text-muted-foreground">
                  Page {currentPage} of {pageCount}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= pageCount}
                    onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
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

      {/* Order Details Dialog */}
      <Dialog
        open={selectedOrder !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedOrder(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {selectedOrder ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span>{displayOrderNumber(selectedOrder)}</span>
                  <Badge
                    variant="outline"
                    className={STATUS_BADGE[selectedOrder.status]}
                  >
                    {ORDER_STATUS_LABELS[selectedOrder.status] ??
                      selectedOrder.status}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={PAYMENT_BADGE[selectedOrder.paymentStatus]}
                  >
                    {PAYMENT_LABELS[selectedOrder.paymentStatus]}
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  Placed on {formatDate(selectedOrder.createdAt)}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <div className="rounded-lg border bg-muted/40 p-3">
                  <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Delivery details
                  </p>
                  <div className="flex flex-col gap-1.5">
                    <p className="flex items-center gap-1.5 font-medium">
                      <UserRound
                        aria-hidden="true"
                        className="size-3.5 text-primary"
                      />
                      {selectedOrder.customerName}
                    </p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <Phone aria-hidden="true" className="size-3.5" />
                      {selectedOrder.customerPhone}
                    </p>
                    <p className="flex items-start gap-1.5 text-muted-foreground">
                      <MapPin
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0"
                      />
                      <span>{selectedOrder.customerAddress}</span>
                    </p>
                    {selectedOrder.customerNotes ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Note: {selectedOrder.customerNotes}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="rounded-lg border bg-muted/40 p-3">
                  <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Store & payment
                  </p>
                  <div className="flex flex-col gap-1.5">
                    <p className="flex items-center gap-1.5 font-medium">
                      <Store
                        aria-hidden="true"
                        className="size-3.5 text-primary"
                      />
                      {selectedOrder.storeName ?? "Store"}
                    </p>
                    {selectedOrder.storeAddress ? (
                      <p className="text-xs text-muted-foreground">
                        {selectedOrder.storeAddress}
                      </p>
                    ) : null}
                    <p className="mt-1 text-muted-foreground">
                      Method:{" "}
                      <span className="font-medium text-foreground">
                        {selectedOrder.paymentMethod === "stripe"
                          ? "Stripe"
                          : "Cash on delivery"}
                      </span>
                    </p>
                    {selectedOrder.transactionId ? (
                      <p className="text-xs text-muted-foreground">
                        Transaction ID:{" "}
                        <span className="font-mono break-all text-foreground">
                          {selectedOrder.transactionId}
                        </span>
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Products ({selectedOrder.items.length})
                </p>
                <ul className="flex flex-col gap-2">
                  {selectedOrder.items.map((item) => {
                    const effectiveUnitPrice = item.discountPrice ?? item.price;
                    return (
                      <li
                        key={String(item.productId)}
                        className="flex items-center gap-3 rounded-lg border bg-card p-2.5"
                      >
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt={item.name}
                              width={48}
                              height={48}
                              unoptimized
                              className="size-full object-contain"
                            />
                          ) : (
                            <Package
                              aria-hidden="true"
                              className="size-5 text-muted-foreground"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatPrice(effectiveUnitPrice)}
                            {item.unit ? ` per ${unitLabel(item.unit)}` : ""} ·{" "}
                            Qty {item.quantity}
                          </p>
                        </div>
                        <p className="shrink-0 font-semibold tabular-nums">
                          {formatPrice(item.subtotal)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="tabular-nums">
                    {formatPrice(selectedOrder.subtotal)}
                  </span>
                </div>
                {selectedOrder.discount > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="text-primary tabular-nums">
                      -{formatPrice(selectedOrder.discount)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery charge</span>
                  <span className="tabular-nums">
                    {selectedOrder.deliveryCharge === 0
                      ? "Free"
                      : formatPrice(selectedOrder.deliveryCharge)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold">
                  <span>Grand total</span>
                  <span className="tabular-nums">
                    {formatPrice(selectedOrder.totalAmount)}
                  </span>
                </div>
              </div>

              <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
                <Link
                  href={`/dashboard/customer/orders/${selectedOrder._id}`}
                  className={buttonVariants({
                    variant: "outline",
                    className: "gap-1.5",
                  })}
                >
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                  Full page
                </Link>
                <div className="flex flex-wrap gap-2">
                  {canRetryPayment(selectedOrder) ? (
                    <RetryPaymentButton orderId={selectedOrder._id} />
                  ) : null}
                  {canCancelOrder(selectedOrder) ? (
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={cancellingId === selectedOrder._id}
                      onClick={() => setCancelTarget(selectedOrder)}
                    >
                      Cancel order
                    </Button>
                  ) : null}
                </div>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Cancel confirmation dialog */}
      <AlertDialog
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelTarget
                ? `${displayOrderNumber(cancelTarget)} (${formatPrice(cancelTarget.totalAmount)}) will be cancelled and reserved stock will be released. This cannot be undone.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep order</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => void handleConfirmCancel()}
            >
              Confirm cancellation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
