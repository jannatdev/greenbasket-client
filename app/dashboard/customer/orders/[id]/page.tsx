"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import { fetchOrder, OrderApiError, type Order } from "@/lib/api/orders";
import { formatPrice, unitLabel } from "@/lib/product-format";
import { PageHeader } from "@/components/dashboard/page-header";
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

interface OrderDetailsPageProps {
  params: Promise<{ id: string }>;
}

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  paid: "border-transparent bg-primary/10 text-primary",
  unpaid: "border-transparent bg-muted text-muted-foreground",
  failed: "border-transparent bg-destructive/10 text-destructive",
  cancelled: "border-transparent bg-destructive/10 text-destructive",
};

/**
 * `/dashboard/customer/orders/[id]` - the order details page linked
 * from the payment success screen. Reads the order straight from the
 * backend, including the server-calculated amounts and payment status.
 */
export default function OrderDetailsPage({ params }: OrderDetailsPageProps) {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [orderId, setOrderId] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
    if (orderId) router.replace(loginUrlFor(`/dashboard/customer/orders/${orderId}`));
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
            <Button render={<Link href="/dashboard/customer/orders" />} variant="outline">
              Back to my orders
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Order details"
        description={`Order ${order._id}`}
        actions={
          <Link href="/dashboard/customer/orders" className={buttonVariants({ variant: "outline" })}>
            My orders
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Items</CardTitle>
            <CardDescription>Products included in this order.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {order.items.map((item) => (
              <div
                key={item.productId}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(item.discountPrice ?? item.price)}
                    {item.unit ? ` per ${unitLabel(item.unit)}` : ""} ·{" "}
                    {item.quantity} × {formatPrice(item.price)}
                  </p>
                </div>
                <p className="shrink-0 font-semibold tabular-nums">
                  {formatPrice(item.subtotal)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Summary + status */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Summary</CardTitle>
            <CardDescription>Amounts calculated by the server.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <SummaryRow label="Subtotal" value={formatPrice(order.subtotal)} />
            <SummaryRow label="Discount" value={`-${formatPrice(order.discount)}`} />
            <SummaryRow
              label="Delivery charge"
              value={
                order.deliveryCharge === 0
                  ? "Free"
                  : formatPrice(order.deliveryCharge)
              }
            />
            <div className="flex items-center justify-between gap-3 border-t pt-3">
              <span className="font-medium">Total payable</span>
              <span className="text-lg font-bold tabular-nums">
                {formatPrice(order.totalAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 border-t pt-3">
              <span className="text-muted-foreground">Payment status</span>
              <Badge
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
              <Badge variant="outline">{order.status}</Badge>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Payment method</span>
              <Badge variant="outline">
                {order.paymentMethod === "stripe" ? "Stripe" : "Cash on delivery"}
              </Badge>
            </div>

            {order.paymentStatus === "unpaid" &&
            order.paymentMethod === "stripe" ? (
              <p className="rounded-lg bg-accent/60 p-3 text-xs text-accent-foreground">
                This order is awaiting payment. Open checkout again to complete
                it.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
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
