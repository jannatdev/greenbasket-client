import { PaymentSuccessContent } from "@/components/payment/payment-success";
import { MissingSessionView } from "@/app/payment/success/missing-session-view";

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
  return <MissingSessionView />;
}
