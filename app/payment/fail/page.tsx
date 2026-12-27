import { PaymentFailView } from "@/app/payment/fail/fail-view";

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

  return <PaymentFailView orderId={order_id} />;
}
