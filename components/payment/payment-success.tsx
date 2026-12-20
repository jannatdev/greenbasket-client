"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShoppingCart,
} from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { useCart } from "@/contexts/cart-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import {
  checkoutVerify,
  PaymentApiError,
  type PaymentVerification,
} from "@/lib/api/payment";
import { formatPrice } from "@/lib/product-format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { RetryPaymentButton } from "@/components/payment/retry-payment-button";

interface PaymentSuccessContentProps {
  /** Stripe Checkout Session id from the success redirect. */
  sessionId: string;
}

/**
 * `/payment/success` body.
 *
 * The redirect alone is never treated as proof of payment: the backend
 * re-retrieves the session from Stripe and only reports success when the
 * money is captured. Only then are the purchased lines removed from the
 * cart - items added later (and unpaid orders) stay untouched.
 */
export function PaymentSuccessContent({
  sessionId,
}: PaymentSuccessContentProps) {
  const { user, isPending } = useAuth();
  const { removeOrderedItems } = useCart();
  const [verification, setVerification] = useState<PaymentVerification | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [checking, setChecking] = useState(true);

  // The cart is cleared exactly once, even if verification re-runs.
  const cartClearedRef = useRef(false);

  /**
   * Verifies the session against the backend. Every state update happens
   * after the request settles, so calling this from the mount effect
   * never triggers a synchronous cascading render.
   */
  const verify = useCallback(async () => {
    try {
      setNeedsLogin(false);
      const result = await checkoutVerify(sessionId);
      setVerification(result);

      if (result.verified && !cartClearedRef.current) {
        cartClearedRef.current = true;
        // Remove only the products that were part of this paid order.
        removeOrderedItems(result.items);
        toast.add({
          type: "success",
          title: "Payment confirmed",
          description: `Order ${result.orderId} has been paid successfully.`,
        });
      }
    } catch (caught) {
      if (caught instanceof PaymentApiError && caught.status === 401) {
        setNeedsLogin(true);
      }
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : "Payment verification failed.",
      );
    } finally {
      setChecking(false);
    }
  }, [sessionId, removeOrderedItems]);

  /** Manual retry: show the spinner again, then re-verify. */
  const recheck = () => {
    setChecking(true);
    setError(null);
    void verify();
  };

  useEffect(() => {
    // Wait until Better Auth finishes resolving the session so the
    // Bearer token is attached before calling POST /api/v1/payment/verify.
    if (isPending) return;
    if (!user) {
      setNeedsLogin(true);
      setError("Please sign in to verify this payment.");
      setChecking(false);
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, isPending, user?.id]);

  // Still verifying (first run) - the redirect alone proves nothing.
  if (!verification && !error) {
    return (
      <StatusCard
        icon={
          <Loader2
            aria-hidden="true"
            className="size-10 animate-spin text-primary"
          />
        }
        title="Confirming your payment"
        description="Please wait while we verify this payment with Stripe. This only takes a moment."
      />
    );
  }

  if (error && !verification) {
    return (
      <StatusCard
        icon={
          <AlertTriangle
            aria-hidden="true"
            className="size-10 text-destructive"
          />
        }
        title={needsLogin ? "Sign in required" : "We could not verify the payment"}
        description={error}
        actions={
          needsLogin ? (
            <Button
              render={
                <Link
                  href={loginUrlFor(
                    `/payment/success?session_id=${encodeURIComponent(sessionId)}`,
                  )}
                />
              }
            >
              Sign in to verify
            </Button>
          ) : (
            <>
              <Button onClick={recheck} disabled={checking}>
                <RefreshCw aria-hidden="true" className="size-4" />
                Try again
              </Button>
              <Button render={<Link href="/dashboard/customer/checkout" />} variant="outline">
                Back to checkout
              </Button>
            </>
          )
        }
      />
    );
  }

  if (!verification) return null;

  if (verification.verified) {
    return (
      <Card className="w-full max-w-lg">
        <CardHeader className="items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary/10">
            <CheckCircle2 aria-hidden="true" className="size-8 text-primary" />
          </span>
          <CardTitle className="text-2xl">Payment successful!</CardTitle>
          <CardDescription>
            Your payment was confirmed by Stripe. A confirmation will be sent
            to your email.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <DetailRow label="Order ID">
            <Link
              href={`/dashboard/customer/orders/${verification.orderId}`}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {verification.orderId}
            </Link>
          </DetailRow>
          <DetailRow label="Transaction ID">
            <span className="font-mono break-all">
              {verification.transactionId ?? "—"}
            </span>
          </DetailRow>
          <DetailRow label="Amount">
            <span className="font-semibold tabular-nums">
              {formatPrice(verification.amount)}
            </span>
          </DetailRow>
          <DetailRow label="Payment status">
            <Badge className="border-transparent bg-primary/10 text-primary">
              Paid
            </Badge>
          </DetailRow>

          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Button
              render={<Link href="/dashboard/customer/orders" />}
              className="flex-1"
            >
              My Orders
            </Button>
            <Button
              render={<Link href={`/dashboard/customer/orders/${verification.orderId}`} />}
              variant="outline"
              className="flex-1"
            >
              View order details
            </Button>
          </div>
          <Button
            render={<Link href="/shop" />}
            variant="ghost"
            className="w-full"
          >
            <ShoppingCart aria-hidden="true" className="size-4" />
            Continue shopping
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (verification.status === "failed" || verification.status === "cancelled") {
    return (
      <StatusCard
        icon={
          <AlertTriangle
            aria-hidden="true"
            className="size-10 text-destructive"
          />
        }
        title={
          verification.status === "failed"
            ? "Payment failed"
            : "Payment was not completed"
        }
        description={`${verification.message} Your order ${verification.orderId} is still unpaid and your cart was kept exactly as it was.`}
        actions={
          <>
            <RetryPaymentButton orderId={verification.orderId} />
            <Button
              render={<Link href="/dashboard/customer/checkout" />}
              variant="outline"
            >
              Back to checkout
            </Button>
          </>
        }
      />
    );
  }

  // Paid asynchronously (e.g. bank transfer) - not confirmed yet.
  return (
    <StatusCard
      icon={<Clock aria-hidden="true" className="size-10 text-muted-foreground" />}
      title="Payment is processing"
      description={`${verification.message} Your order ${verification.orderId} stays unpaid until Stripe confirms it - your cart is untouched.`}
      actions={
        <>
          <Button onClick={recheck} disabled={checking}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Check again
          </Button>
          <Button
            render={<Link href={`/dashboard/customer/orders/${verification.orderId}`} />}
            variant="outline"
          >
            View order
          </Button>
        </>
      }
    />
  );
}

/** Centred card used by every non-success verification state. */
function StatusCard({
  icon,
  title,
  description,
  actions,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-muted">
          {icon}
        </span>
        <CardTitle className="text-2xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {actions ? (
        <CardContent className="flex flex-col gap-2 sm:flex-row">
          {actions}
        </CardContent>
      ) : null}
    </Card>
  );
}

/** One key/value line in the payment receipt. */
function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border pb-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}
