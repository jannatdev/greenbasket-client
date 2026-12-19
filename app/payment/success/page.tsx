import Link from "next/link";

import { PaymentSuccessContent } from "@/components/payment/payment-success";
import { Button } from "@/components/ui/button";import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Rendered on the Stripe redirect with per-request query params, so the
// route blocks instead of trying to prerender a static shell.
export const instant = false;

type PaymentSuccessProps = {
  searchParams: Promise<{
    session_id?: string;
    order_id?: string;
  }>;
};

/**
 * `/payment/success` - where Stripe sends the customer after checkout.
 *
 * Stripe only provides the session id here; the page asks the backend to
 * confirm the payment against Stripe before anything is marked as paid
 * (see `components/payment/payment-success.tsx`).
 */
export default async function PaymentSuccessPage({
  searchParams,
}: PaymentSuccessProps) {
  const { session_id } = await searchParams;

  if (session_id) {
    return <PaymentSuccessContent sessionId={session_id} />;
  }

  // No session reference: the redirect did not carry a verifiable payment.
  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="items-center text-center">
        <CardTitle className="text-2xl">Payment reference missing</CardTitle>
        <CardDescription>
          We received the success redirect without a Stripe session id, so the
          payment cannot be verified. If you completed a payment, it will be
          confirmed automatically - check your order history shortly.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 sm:flex-row">
        <Button render={<Link href="/dashboard/customer/orders" />} className="flex-1">
          My orders
        </Button>
        <Button render={<Link href="/dashboard/customer/checkout" />} variant="outline" className="flex-1">
          Back to checkout
        </Button>
      </CardContent>
    </Card>
  );
}
