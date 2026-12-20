import { ApiError, apiFetch } from "@/lib/api/http";

/** Response `data` of POST /api/v1/payment/create-checkout-session. */
export interface CheckoutSessionData {
  sessionId: string;
  checkoutUrl: string;
}

/**
 * Response `data` of POST /api/v1/payment/verify - the backend's answer
 * after re-checking the Stripe Checkout Session server-side.
 */
export interface PaymentVerification {
  /** True only when Stripe confirmed the money was captured. */
  verified: boolean;
  status: "paid" | "pending" | "failed" | "cancelled";
  message: string;
  orderId: string;
  paymentId: string | null;
  /** Stripe PaymentIntent id - shown to the customer as transaction id. */
  transactionId: string | null;
  amount: number;
  currency: string;
  orderPaymentStatus: string;
  orderStatus: string;
  /** Products in the paid order - the client removes exactly these. */
  items: Array<{ productId: string; quantity: number }>;
}

/** Error thrown when the payment API rejects a request. */
export class PaymentApiError extends ApiError {
  constructor(message: string, status: number) {
    super(message, status);
    this.name = "PaymentApiError";
  }
}

/** Normalises any thrown value into a `PaymentApiError`. */
const asPaymentError = (error: unknown, fallback: string): PaymentApiError => {
  if (error instanceof PaymentApiError) return error;
  if (error instanceof ApiError) {
    return new PaymentApiError(error.message, error.status);
  }
  if (error instanceof Error && error.message) {
    return new PaymentApiError(error.message, 0);
  }
  return new PaymentApiError(fallback, 0);
};

/** Milliseconds to wait before retrying a transport-level failure. */
const RETRY_DELAY_MS = 800;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * POST /api/v1/payment/create-checkout-session - asks the backend to
 * create the Stripe Checkout Session for an already-created order.
 * The amount is recalculated on the server; the browser only sends
 * `{ orderId }`.
 *
 * Uses `apiFetch` so the Better Auth session token/cookie is attached.
 * A transport failure (backend restarting, brief network hiccup) is
 * retried once: the server creates sessions under an idempotency key,
 * so the retry returns the same session instead of charging twice.
 */
export async function createCheckoutSession(
  orderId: string,
): Promise<CheckoutSessionData> {
  const request = async (): Promise<CheckoutSessionData> => {
    try {
      const payload = await apiFetch<{ data?: CheckoutSessionData }>(
        "/api/v1/payment/create-checkout-session",
        {
          method: "POST",
          body: { orderId },
        },
      );

      if (!payload?.data?.checkoutUrl) {
        throw new PaymentApiError(
          "The payment session could not be started.",
          500,
        );
      }

      return payload.data;
    } catch (error) {
      throw asPaymentError(error, "The payment session could not be started.");
    }
  };

  try {
    return await request();
  } catch (caught) {
    // Only transport failures (status 0) are retried - HTTP errors are
    // real rejections (409 already paid, 502 Stripe declined…) and
    // repeating them would just fail the same way.
    if (caught instanceof PaymentApiError && caught.status === 0) {
      await sleep(RETRY_DELAY_MS);
      return request();
    }
    throw caught;
  }
}

/**
 * POST /api/v1/payment/verify - confirms a checkout session against
 * Stripe from the backend. Used by the success page: the redirect alone
 * is never treated as proof of payment.
 */
export async function checkoutVerify(
  sessionId: string,
): Promise<PaymentVerification> {
  try {
    const payload = await apiFetch<{ data?: PaymentVerification }>(
      "/api/v1/payment/verify",
      {
        method: "POST",
        body: { sessionId },
      },
    );

    if (!payload?.data) {
      throw new PaymentApiError("Payment verification failed.", 500);
    }

    return payload.data;
  } catch (error) {
    throw asPaymentError(error, "Payment verification failed.");
  }
}

/** One payment record as returned by GET /api/v1/payment. */
export interface PaymentRecord {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  status: "paid" | "pending" | "failed" | "cancelled";
  method: "stripe" | "cod";
  /** Stripe PaymentIntent id - the public transaction id. */
  transactionId: string | null;
  /** ISO date the payment record was written. */
  createdAt: string;
}

/**
 * GET /api/v1/payment - payment records, newest first. Feeds the admin
 * Transactions page (requires admin session attached by `apiFetch`).
 */
export async function fetchPayments(): Promise<PaymentRecord[]> {
  try {
    const payload = await apiFetch<{ data?: PaymentRecord[] }>(
      "/api/v1/payment",
      { cache: "no-store" },
    );

    if (!payload?.data) {
      throw new PaymentApiError("Payments could not be loaded.", 500);
    }

    return payload.data;
  } catch (error) {
    throw asPaymentError(error, "Payments could not be loaded.");
  }
}
