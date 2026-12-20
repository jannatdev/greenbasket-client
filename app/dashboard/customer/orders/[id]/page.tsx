"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Package, Phone, Store, UserRound, XCircle } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import {
  ORDER_STATUS_LABELS,
  cancelCustomerOrder,
  fetchOrder,
  OrderApiError,
  type CustomerOrder,
  type OrderStatus,
} from "@/lib/api/orders";
import { formatPrice, unitLabel } from "@/lib/product-format";
import { PageHeader } from "@/components/dashboard/page-header";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";

interface OrderDetailsPageProps {
  params: Promise<{ id: string }>;
}

const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "border-[#f9a825]/40 bg-[#f9a825]/15 text-foreground",
  confirmed: "border-border bg-muted text-foreground",
  processing: "border-secondary/60 bg-secondary/20 text-secondary-foreground",
  "ready-for-delivery": "border-primary/30 bg-accent text-accent-foreground",
  "out-for-delivery": "border-primary/40 bg-primary/15 text-primary",
  delivered: "border-transparent bg-primary text-primary-foreground",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  paid: "border-primary/30 bg-primary/10 text-primary",
  unpaid: "border-[#f9a825]/40 bg-[#f9a825]/15 text-foreground",
  failed: "border-destructive/30 bg-destructive/10 text-destructive",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

const displayOrderNumber = (order: CustomerOrder): string =>
  order.orderNumber ?? `GB-${order._id.slice(-8).toUpperCase()}`;

/**
 * `/dashboard/customer/orders/[id]` - full order details page linked
 * from My Orders and the payment success screen.
 */
export default function OrderDetailsPage({ params }: OrderDetailsPageProps) {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [orderId, setOrderId] = useState<string | null>(null);
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Unwrap the route param once (App Router params are async).
  useEffect(() => {
    let cancelled = false;
    void params.then((value) => {
      if (!cancelled) setOrderId(value.id);
    });
    return () => {
      cancelled = true;
    };
  }, [params]);

  // Protected page: anonymous visitors go to login and come back here.
  useEffect(() => {
    if (isPending || user) return;
    if (orderId) {
      router.replace(loginUrlFor(`/dashboard/customer/orders/${orderId}`));
    }
  }, [isPending, user, orderId, router]);

  useEffect(() => {
    if (!orderId || !user) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const next = await fetchOrder(orderId);
        if (!cancelled) setOrder(next);
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof OrderApiError || caught instanceof Error
              ? caught.message
              : "The order could not be loaded.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [orderId, user]);

  const handleConfirmCancel = async () => {
    if (!order || cancelling) return;
    setCancelOpen(false);
    setCancelling(true);
    try {
      const updated = await cancelCustomerOrder(order._id);
      setOrder(updated);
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
          caught instanceof Error ? caught.message : "Please try again.",
      });
    } finally {
      setCancelling(false);
    }
  };

  if (isPending || !user || !orderId || loading) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Order details" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-40 w-full rounded-2xl bg-muted" />
          <Skeleton className="h-64 w-full rounded-2xl bg-muted" />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Order details" />
        <Card>
          <CardHeader className="items-center text-center">
            <Package aria-hidden="true" className="size-9 text-muted-foreground" />
            <CardTitle>Order not found</CardTitle>
            <CardDescription>
              {error ?? "This order may have been removed or the link is out of date."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button
              render={<Link href="/dashboard/customer/orders" />}
              variant="outline"
            >
              Back to my orders
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canCancel =
    user.role === "normal-user" &&
    order.status === "pending" &&
    order.paymentStatus !== "paid";
  const canRetry =
    user.role === "normal-user" &&
    order.paymentMethod === "stripe" &&
    order.paymentStatus !== "paid" &&
    order.status !== "cancelled";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Order ${displayOrderNumber(order)}`}
        description={`Placed on ${new Date(order.createdAt).toLocaleString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}`}
        actions={
          <Link
            href="/dashboard/customer/orders"
            className={buttonVariants({ variant: "outline" })}
          >
            My orders
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Delivery & Store */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Delivery information</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <UserRound aria-hidden="true" className="size-4 text-primary" />
                  {order.customerName}
                </p>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Phone aria-hidden="true" className="size-4" />
                  {order.customerPhone}
                </p>
                <p className="flex items-start gap-2 text-muted-foreground">
                  <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>{order.customerAddress}</span>
                </p>
                {order.customerNotes ? (
                  <p className="border-t pt-2 text-xs text-muted-foreground">
                    Note: {order.customerNotes}
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Store information</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <Store aria-hidden="true" className="size-4 text-primary" />
                  {order.storeName ?? "—"}
                </p>
                {order.storeAddress ? (
                  <p className="text-muted-foreground">{order.storeAddress}</p>
                ) : null}
                {order.transactionId ? (
                  <p className="border-t pt-2 text-xs text-muted-foreground">
                    Transaction ID:{" "}
                    <span className="font-mono break-all text-foreground">
                      {order.transactionId}
                    </span>
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>

          {/* Items */}
          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
              <CardDescription>Products included in this order.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {order.items.map((item) => {
                const effectivePrice = item.discountPrice ?? item.price;
                return (
                  <div
                    key={String(item.productId)}
                    className="flex items-center gap-3 rounded-xl border border-border bg-muted p-3"
                  >
                    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={56}
                          height={56}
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
                      <p className="truncate font-medium text-foreground">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatPrice(effectivePrice)}
                        {item.unit ? ` per ${unitLabel(item.unit)}` : ""} ·{" "}
                        {item.quantity} × {formatPrice(effectivePrice)}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums">
                      {formatPrice(item.subtotal)}
                    </p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Summary + status */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Summary</CardTitle>
            <CardDescription>Amounts calculated by the server.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <SummaryRow label="Subtotal" value={formatPrice(order.subtotal)} />
            {order.discount > 0 ? (
              <SummaryRow
                label="Discount"
                value={`-${formatPrice(order.discount)}`}
              />
            ) : null}
            <SummaryRow
              label="Delivery charge"
              value={
                order.deliveryCharge === 0
                  ? "Free"
                  : formatPrice(order.deliveryCharge)
              }
            />
            <div className="flex items-center justify-between gap-3 border-t pt-3">
              <span className="font-medium">Grand total</span>
              <span className="text-lg font-bold tabular-nums">
                {formatPrice(order.totalAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 border-t pt-3">
              <span className="text-muted-foreground">Payment status</span>
              <Badge
                variant="outline"
                className={
                  PAYMENT_STATUS_STYLES[order.paymentStatus] ??
                  "border-transparent bg-muted text-muted-foreground"
                }
              >
                {order.paymentStatus}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Order status</span>
              <Badge
                variant="outline"
                className={ORDER_STATUS_STYLES[order.status]}
              >
                {ORDER_STATUS_LABELS[order.status] ?? order.status}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Payment method</span>
              <Badge variant="outline">
                {order.paymentMethod === "stripe"
                  ? "Stripe"
                  : "Cash on delivery"}
              </Badge>
            </div>

            {canRetry ? (
              <RetryPaymentButton orderId={order._id} className="mt-2 w-full" />
            ) : null}
            {canCancel ? (
              <Button
                type="button"
                variant="outline"
                disabled={cancelling}
                onClick={() => setCancelOpen(true)}
                className="w-full gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                {cancelling ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <XCircle aria-hidden="true" className="size-4" />
                )}
                Cancel order
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
            <AlertDialogDescription>
              {displayOrderNumber(order)} ({formatPrice(order.totalAmount)}) will
              be cancelled and reserved stock will be released. This cannot be
              undone.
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

/** One summary line in the order summary card. */
function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}
