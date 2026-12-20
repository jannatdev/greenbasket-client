import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { RetryPaymentButton } from "@/components/payment/retry-payment-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Rendered on the Stripe redirect with per-request query params, so the
// route blocks instead of trying to prerender a static shell.
export const instant = false;

type PaymentFailProps = {
  searchParams: Promise<{ order_id?: string }>;
};

/**
 * `/payment/fail` - payment could not be completed.
 *
 * The order stays `unpaid` (only the backend can change that) and the
 * cart is left untouched, so the customer can simply retry with the
 * same order.
 */
export default async function PaymentFailPage({
  searchParams,
}: PaymentFailProps) {
  const { order_id } = await searchParams;

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle aria-hidden="true" className="size-8 text-destructive" />
        </span>
        <CardTitle className="text-2xl">Payment failed</CardTitle>
        <CardDescription>
          Your payment could not be processed. Nothing was charged, your order
          is still unpaid and your cart is exactly as you left it.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {order_id ? <RetryPaymentButton orderId={order_id} className="flex-1" /> : null}
        <Button
          render={<Link href="/dashboard/customer/checkout" />}
          variant="outline"
          className="flex-1"
        >
          Back to checkout
        </Button>
        <Button
          render={<Link href="/dashboard/customer/cart" />}
          variant="ghost"
          className="w-full sm:w-auto"
        >
          My cart
        </Button>
      </CardContent>
    </Card>
  );
}
