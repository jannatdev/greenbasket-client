"use client";

import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";

import { createCheckoutSession } from "@/lib/api/payment";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

interface RetryPaymentButtonProps {
  /** The unpaid order that should be paid on the next attempt. */
  orderId: string;
  className?: string;
}

/**
 * Starts a new Stripe Checkout Session for an order that failed or was
 * cancelled. The existing order is re-used, so retrying never creates a
 * duplicate order.
 */
export function RetryPaymentButton({
  orderId,
  className,
}: RetryPaymentButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleRetry = async () => {
    // One request at a time - no duplicate payment sessions.
    if (loading) return;
    setLoading(true);
    try {
      const session = await createCheckoutSession(orderId);
      window.location.assign(session.checkoutUrl);
      // Stay in the loading state while the browser navigates to Stripe.
    } catch (error) {
      toast.add({
        type: "error",
        title: "Could not restart payment",
        description:
          error instanceof Error && error.message
            ? error.message
            : "Please try again in a moment.",
      });
      setLoading(false);
    }
  };

  return (
    <Button onClick={() => void handleRetry()} disabled={loading} className={className}>
      {loading ? (
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      ) : (
        <RotateCcw aria-hidden="true" className="size-4" />
      )}
      {loading ? "Opening Stripe…" : "Retry payment"}
    </Button>
  );
}
