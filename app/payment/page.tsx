import { redirect } from "next/navigation";

// Fully driven by the redirect query string: no static shell to prerender,
// so the route renders per request instead of blocking the build.
export const instant = false;

type PaymentPageProps = {
  searchParams: Promise<{ canceled?: string }>;
};

/**
 * `/payment` - entry point that forwards to the right place.
 * Keeps the legacy `?canceled=true` cancel URL (used by the original
 * Stripe integration) working by sending it to /payment/cancel.
 */
export default async function PaymentPage({ searchParams }: PaymentPageProps) {
  const { canceled } = await searchParams;

  if (canceled === "true") {
    redirect("/payment/cancel");
  }

  redirect("/dashboard/customer/checkout");
}
