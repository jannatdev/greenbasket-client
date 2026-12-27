import { PaymentCancelView } from "@/app/payment/cancel/cancel-view";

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

  return <PaymentCancelView orderId={order_id} />;
}
