"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  AlertTriangle,
  CreditCard,
  Loader2,
  Package,
  ShieldAlert,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { useCart } from "@/contexts/cart-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import { dashboardRoot } from "@/lib/dashboard-nav";
import { createOrder } from "@/lib/api/orders";
import { createCheckoutSession } from "@/lib/api/payment";
import { computeCheckoutTotals } from "@/lib/checkout-pricing";
import { formatPrice, unitLabel } from "@/lib/product-format";
import { CheckoutForm } from "@/components/dashboard/checkout-form";
import type { CheckoutPaymentMethod, CheckoutSubmission } from "@/components/dashboard/checkout-form";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";

/**
 * `/dashboard/customer/checkout` - the single entry point for payment.
 *
 * Flow (Stripe): validate form -> create the order (unpaid) -> send the
 * order id to POST /api/v1/payment/create-checkout-session -> redirect to
 * Stripe's hosted checkout. The cart is never touched here; it is only
 * cleared after the backend verifies the payment (/payment/success).
 * Cash on delivery confirms at order creation instead.
 */
export default function CustomerCheckoutPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();
  const { items, count, hydrated, syncState, refresh, removeOrderedItems } = useCart();

  // Nothing is selected up front: an order must never be created before
  // the customer explicitly picks COD or Stripe (the default used to be
  // "cod", so an accidental submit silently produced a cash order).
  const [paymentMethod, setPaymentMethod] =
    useState<CheckoutPaymentMethod | null>(null);
  const [submitting, setSubmitting] = useState(false);
  /** "placing order" | "opening Stripe" - drives the button label. */
  const [phase, setPhase] = useState<"idle" | "placing" | "session">("idle");

  // Guards against double clicks even before React re-renders.
  const inFlightRef = useRef(false);
  /**
   * Order already created for the current cart + payment method.
   * Re-used on retry so a failed session request never produces
   * duplicate orders - but never across payment methods, otherwise a
   * COD order would be sent to the Stripe endpoint (409) and the
   * customer would never reach the Stripe checkout.
   */
  const pendingOrderRef = useRef<{
    id: string;
    signature: string;
    paymentMethod: CheckoutPaymentMethod;
  } | null>(null);

  // Preview totals only - the server recalculates the real amount from
  // MongoDB prices when the order and the Stripe session are created.
  const totals = useMemo(
    () =>
      computeCheckoutTotals(
        items.map((item) => ({
          price: item.regularPrice ?? item.price,
          discountPrice:
            item.regularPrice && item.regularPrice !== item.price
              ? item.price
              : undefined,
          quantity: item.quantity,
        })),
      ),
    [items],
  );
  // Same signature the retry guard uses (product + quantity only).
  const cartSignature = useMemo(
    () =>
      items
        .map((item) => `${item.productId}:${item.quantity}`)
        .sort()
        .join("|"),
    [items],
  );

  // Protected page: anonymous visitors go to login and come back here.
  useEffect(() => {
    if (isPending || user) return;
    router.replace(loginUrlFor("/dashboard/customer/checkout"));
  }, [isPending, user, router]);

  // Ensure the customer's cart reflects latest MongoDB prices/stock/stores.
  useEffect(() => {
    if (isPending || !user || user.role !== "normal-user") return;
    void refresh();
  }, [isPending, user, refresh]);

  const hasBlockingIssue = useMemo(
    () =>
      items.some(
        (item) =>
          item.isAvailable === false ||
          (typeof item.stock === "number" &&
            (item.stock <= 0 || item.quantity > item.stock)),
      ),
    [items],
  );

  if (isPending || !user || !hydrated || (syncState === "syncing" && items.length === 0)) {
    return <CheckoutSkeleton />;
  }

  // Only signed-in customers may order: managers and admins manage
  // stores, they do not shop here.
  if (user.role !== "normal-user") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Checkout"
          description="Confirm your delivery details and choose a payment method."
        />
        <EmptyState
          icon={ShieldAlert}
          title="Customers only"
          description="Only customer accounts can place orders. Sign in with a customer account to check out."
          action={
            <Button render={<Link href={dashboardRoot(user.role)} />}>
              Go to my dashboard
            </Button>
          }
        />
      </div>
    );
  }

  const handlePlaceOrder = async (submission: CheckoutSubmission) => {
    if (inFlightRef.current) return;
    if (!submission.paymentMethod) {
      toast.add({
        type: "error",
        title: "Choose a payment method",
        description: "Select Cash on Delivery or Stripe before placing your order.",
      });
      return;
    }
    if (items.length === 0) {
      toast.add({
        type: "error",
        title: "Your cart is empty",
        description: "Add products to your cart before placing an order.",
      });
      return;
    }
    if (hasBlockingIssue) {
      toast.add({
        type: "error",
        title: "Review your cart",
        description:
          "Some items are unavailable or exceed available stock. Please update your cart before checking out.",
      });
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setPhase("placing");

    try {
      // 1) Create the order - prices stay on the server; the browser only
      //    sends product ids, quantities and the delivery details.
      //    An existing order is reused only when the cart AND the payment
      //    method match: handing a COD order to the Stripe endpoint would
      //    fail with 409 and the customer would never reach Stripe.
      const reusable = pendingOrderRef.current;
      let orderId =
        reusable &&
        reusable.signature === cartSignature &&
        reusable.paymentMethod === submission.paymentMethod
          ? reusable.id
          : undefined;

      if (!orderId) {
        const order = await createOrder({
          userId: user?.id,
          customer: submission.customer,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          paymentMethod: submission.paymentMethod,
        });
        orderId = order._id;
        pendingOrderRef.current = {
          id: order._id,
          signature: cartSignature,
          paymentMethod: submission.paymentMethod,
        };

        // Cash on delivery: the backend confirmed the order, so the
        // purchased lines leave the cart (Stripe orders keep their cart
        // until /payment/success verifies the payment).
        if (submission.paymentMethod === "cod") {
          removeOrderedItems(
            order.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
          );
          toast.add({
            type: "success",
            title: "Order placed",
            description: `Order ${order._id} was created. Pay in cash on delivery.`,
          });
          // Land on the order history, not the dashboard overview.
          router.push("/dashboard/customer/orders");
          return;
        }
      }

      // 2) Ask the backend to create the Stripe Checkout Session for the
      //    order id, then hand the browser over to Stripe.
      setPhase("session");
      const session = await createCheckoutSession(orderId);
      window.location.assign(session.checkoutUrl);
      // Intentionally no reset: the page is navigating away, and keeping
      // the button disabled prevents duplicate payment requests.
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Something went wrong while placing your order.";
      toast.add({
        type: "error",
        title:
          submission.paymentMethod === "stripe"
            ? "Could not start payment"
            : "Order failed",
        description: message,
      });
      inFlightRef.current = false;
      setSubmitting(false);
      setPhase("idle");
    }
  };

  const empty = items.length === 0;
  const buttonLabel =
    !paymentMethod
      ? "Select a payment method"
      : phase === "session"
        ? "Redirecting to Stripe…"
        : phase === "placing"
          ? "Placing order…"
          : paymentMethod === "stripe"
            ? "Pay with Stripe"
            : "Place order";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Checkout"
        description="Confirm your delivery details and choose a payment method."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CheckoutForm
            onPlaceOrder={handlePlaceOrder}
            submitting={submitting}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={setPaymentMethod}
          />
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Order summary</CardTitle>
            <CardDescription>Review items before placing the order.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {hasBlockingIssue ? (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>
                  Some cart items are unavailable or exceed current stock.{" "}
                  <Link href="/dashboard/customer/cart" className="underline">
                    Return to My Cart
                  </Link>{" "}
                  to adjust them.
                </span>
              </div>
            ) : null}

            {empty ? (
              <EmptyState
                icon={Package}
                title="No items to review"
                description="Add products to your cart to see them here."
                className="border-0 bg-transparent py-5"
              />
            ) : (
              <ul className="flex flex-col gap-3">
                {items.map((item) => (
                  <li
                    key={item.productId}
                    className="flex gap-3 rounded-xl border border-border bg-muted p-2.5"
                  >
                    <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={48}
                          height={48}
                          unoptimized
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Package
                          aria-hidden="true"
                          className="size-5 text-muted-foreground"
                        />
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="truncate font-medium text-foreground">
                        {item.name}
                      </p>
                      {item.storeName ? (
                        <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                          <Store aria-hidden="true" className="size-3 shrink-0 text-primary" />
                          {item.storeName}
                        </p>
                      ) : null}
                      <p className="text-xs text-muted-foreground">
                        {formatPrice(item.price)}
                        {item.unit ? ` per ${unitLabel(item.unit)}` : ""} ·{" "}
                        {item.quantity} × {formatPrice(item.price)}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-col gap-3 border-t pt-3">
              <SummaryRow label="Total items" value={String(count)} />
              <SummaryRow label="Subtotal" value={formatPrice(totals.subtotal)} />
              <SummaryRow label="Discount" value={`-${formatPrice(totals.discount)}`} />
              <SummaryRow
                label="Delivery charge"
                value={
                  totals.deliveryCharge === 0
                    ? "Free"
                    : formatPrice(totals.deliveryCharge)
                }
              />
              <div className="flex items-center justify-between gap-3 border-t pt-3">
                <span className="font-medium">Grand total</span>
                <span className="text-lg font-bold tabular-nums">
                  {formatPrice(totals.total)}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              form="checkout-form"
              disabled={empty || hasBlockingIssue || submitting || !paymentMethod}
              className="mt-2 w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {submitting ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : !paymentMethod ? (
                <CreditCard aria-hidden="true" className="size-4" />
              ) : paymentMethod === "stripe" ? (
                <ShieldCheck aria-hidden="true" className="size-4" />
              ) : (
                <Truck aria-hidden="true" className="size-4" />
              )}
              {buttonLabel}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {paymentMethod
                ? "Payment is verified on the server before confirmation."
                : "Choose a payment method above to continue."}
            </p>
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

/** Shown while the auth session resolves (avoids a redirect flash). */
function CheckoutSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Checkout" description="Confirm your delivery details and choose a payment method." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Skeleton className="h-72 w-full rounded-2xl bg-muted" />
          <Skeleton className="h-56 w-full rounded-2xl bg-muted" />
        </div>
        <Skeleton className="h-96 w-full rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
