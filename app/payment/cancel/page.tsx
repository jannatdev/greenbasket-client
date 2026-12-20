import Link from "next/link";
import { XCircle } from "lucide-react";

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

type PaymentCancelProps = {
  searchParams: Promise<{ order_id?: string }>;
};

/**
 * `/payment/cancel` - the customer backed out of Stripe Checkout.
 *
 * The order stays `unpaid` and the cart keeps every item, so retrying
 * (or checking out again later) needs no clean-up.
 */
export default async function PaymentCancelPage({
  searchParams,
}: PaymentCancelProps) {
  const { order_id } = await searchParams;

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-muted">
          <XCircle aria-hidden="true" className="size-8 text-muted-foreground" />
        </span>
        <CardTitle className="text-2xl">Payment cancelled</CardTitle>
        <CardDescription>
          You cancelled the payment before completing it. Your order remains
          unpaid and your cart has been kept - you can retry whenever you
          are ready.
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
