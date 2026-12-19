import { API_BASE_URL } from "@/lib/api/products";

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

interface ApiErrorPayload {
  success?: boolean;
  message?: string;
}

/** Error thrown when the payment API rejects a request. */
export class PaymentApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "PaymentApiError";
  }
}

/**
 * Wraps a network-level failure (API not running, wrong host, blocked by
 * the browser…) with an actionable message instead of a bare
 * "fetch failed" when the payment step cannot even be reached.
 */
const networkError = (path: string, caught: unknown): PaymentApiError => {
  const detail =
    caught instanceof Error && caught.message
      ? caught.message
      : "network error";
  return new PaymentApiError(
    `Could not reach the GreenBasket API at ${API_BASE_URL}${path} (${detail}). ` +
      "Start the backend with `npm run dev` inside greenbasket-server, then retry.",
    0,
  );
};

/** Performs a POST request, converting transport failures into PaymentApiError. */
const postJson = async (path: string, body: unknown): Promise<Response> => {
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (caught) {
    throw networkError(path, caught);
  }
};

/**
 * POST /api/v1/payment/create-checkout-session - asks the backend to
 * create the Stripe Checkout Session for an already-created order.
 * The amount is recalculated on the server; the browser only sends
 * `{ orderId }`.
 */
export async function createCheckoutSession(
  orderId: string,
): Promise<CheckoutSessionData> {
  const response = await postJson("/api/v1/payment/create-checkout-session", {
    orderId,
  });

  const payload = (await response.json().catch(() => null)) as
    | (ApiErrorPayload & { data?: CheckoutSessionData })
    | null;

  if (!response.ok || !payload?.data?.checkoutUrl) {
    throw new PaymentApiError(
      payload?.message ?? "The payment session could not be started.",
      response.status,
    );
  }

  return payload.data;
}

/**
 * POST /api/v1/payment/verify - confirms a checkout session against
 * Stripe from the backend. Used by the success page: the redirect alone
 * is never treated as proof of payment.
 */
export async function checkoutVerify(
  sessionId: string,
): Promise<PaymentVerification> {
  const response = await postJson("/api/v1/payment/verify", { sessionId });

  const payload = (await response.json().catch(() => null)) as
    | (ApiErrorPayload & { data?: PaymentVerification })
    | null;

  if (!response.ok || !payload?.data) {
    throw new PaymentApiError(
      payload?.message ?? "Payment verification failed.",
      response.status,
    );
  }

  return payload.data;
}
