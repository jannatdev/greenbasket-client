"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("payment");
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
          title: t("toast.paidTitle"),
          description: t("toast.paidDescription", { orderId: result.orderId }),
        });
      }
    } catch (caught) {
      if (caught instanceof PaymentApiError && caught.status === 401) {
        setNeedsLogin(true);
      }
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : t("verifyFailed.fallback"),
      );
    } finally {
      setChecking(false);
    }
  }, [sessionId, removeOrderedItems, t]);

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
      setError(t("signInRequired.message"));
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
        title={t("verifying.title")}
        description={t("verifying.description")}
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
        title={needsLogin ? t("signInRequired.title") : t("verifyFailed.title")}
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
              {t("signInRequired.button")}
            </Button>
          ) : (
            <>
              <Button onClick={recheck} disabled={checking}>
                <RefreshCw aria-hidden="true" className="size-4" />
                {t("retry")}
              </Button>
              <Button render={<Link href="/dashboard/customer/checkout" />} variant="outline">
                {t("backToCheckout")}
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
          <CardTitle className="text-2xl">{t("success.title")}</CardTitle>
          <CardDescription>{t("success.description")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <DetailRow label={t("detail.orderId")}>
            <Link
              href={`/dashboard/customer/orders/${verification.orderId}`}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {verification.orderId}
            </Link>
          </DetailRow>
          <DetailRow label={t("detail.transactionId")}>
            <span className="font-mono break-all">
              {verification.transactionId ?? "—"}
            </span>
          </DetailRow>
          <DetailRow label={t("detail.amount")}>
            <span className="font-semibold tabular-nums">
              {formatPrice(verification.amount)}
            </span>
          </DetailRow>
          <DetailRow label={t("detail.paymentStatus")}>
            <Badge className="border-transparent bg-primary/10 text-primary">
              {t("paid")}
            </Badge>
          </DetailRow>

          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Button
              render={<Link href="/dashboard/customer/orders" />}
              className="flex-1"
            >
              {t("myOrders")}
            </Button>
            <Button
              render={<Link href={`/dashboard/customer/orders/${verification.orderId}`} />}
              variant="outline"
              className="flex-1"
            >
              {t("viewOrderDetails")}
            </Button>
          </div>
          <Button
            render={<Link href="/shop" />}
            variant="ghost"
            className="w-full"
          >
            <ShoppingCart aria-hidden="true" className="size-4" />
            {t("continueShopping")}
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
            ? t("fail.title")
            : t("result.notCompleted.title")
        }
        description={t("result.unpaidDescription", {
          message: verification.message,
          orderId: verification.orderId,
        })}
        actions={
          <>
            <RetryPaymentButton orderId={verification.orderId} />
            <Button
              render={<Link href="/dashboard/customer/checkout" />}
              variant="outline"
            >
              {t("backToCheckout")}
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
      title={t("result.processing.title")}
      description={t("result.processing.description", {
        message: verification.message,
        orderId: verification.orderId,
      })}
      actions={
        <>
          <Button onClick={recheck} disabled={checking}>
            <RefreshCw aria-hidden="true" className="size-4" />
            {t("checkAgain")}
          </Button>
          <Button
            render={<Link href={`/dashboard/customer/orders/${verification.orderId}`} />}
            variant="outline"
          >
            {t("viewOrder")}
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
