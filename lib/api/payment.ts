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
 * A transport failure (backend restarting, brief network hiccup) is
 * retried once: the server creates sessions under an idempotency key,
 * so the retry returns the same session instead of charging twice.
 */
export async function createCheckoutSession(
  orderId: string,
): Promise<CheckoutSessionData> {
  const request = async (): Promise<CheckoutSessionData> => {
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
 * Transactions page (written by Stripe checkout verification/webhooks).
 */
export async function fetchPayments(): Promise<PaymentRecord[]> {
  const path = "/api/v1/payment";
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { cache: "no-store" });
  } catch (caught) {
    throw networkError(path, caught);
  }

  const payload = (await response.json().catch(() => null)) as
    | (ApiErrorPayload & { data?: PaymentRecord[] })
    | null;

  if (!response.ok || !payload?.data) {
    throw new PaymentApiError(
      payload?.message ?? "Payments could not be loaded.",
      response.status,
    );
  }

  return payload.data;
}
