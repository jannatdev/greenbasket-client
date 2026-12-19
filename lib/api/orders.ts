import { API_BASE_URL } from "@/lib/api/products";

/** Payload accepted by POST /api/v1/orders (no prices - server computes). */
export interface CreateOrderInput {
  /** Better Auth user id when the customer is signed in. */
  userId?: string;
  customer: {
    name: string;
    phone: string;
    address: string;
    notes?: string;
  };
  items: Array<{ productId: string; quantity: number }>;
  paymentMethod: "cod" | "stripe";
}

/** One order line as stored (and returned) by the backend. */
export interface OrderItem {
  productId: string;
  storeId?: string | null;
  name: string;
  image: string;
  unit: string;
  price: number;
  discountPrice?: number;
  quantity: number;
  subtotal: number;
}

/** Order as serialized by the Express API. */
export interface Order {
  _id: string;
  userId?: string | null;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerNotes?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  totalAmount: number;
  currency: string;
  paymentMethod: "cod" | "stripe";
  paymentStatus: "unpaid" | "paid" | "failed" | "cancelled";
  status: "pending" | "processing" | "delivered" | "cancelled";
  stripeSessionId?: string | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ApiErrorPayload {
  success?: boolean;
  message?: string;
}

/** Error thrown when the orders API rejects a request. */
export class OrderApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "OrderApiError";
  }
}

const parsePayload = async (
  response: Response,
): Promise<(ApiErrorPayload & { order?: Order }) | null> =>
  (await response.json().catch(() => null)) as
    | (ApiErrorPayload & { order?: Order })
    | null;

/**
 * POST /api/v1/orders - places the order with an initial `unpaid`
 * payment status and returns it (including the backend-calculated
 * totals) so the Stripe session can be created for that order id.
 */
export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const response = await fetch(`${API_BASE_URL}/api/v1/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const payload = await parsePayload(response);
  if (!response.ok || !payload?.order) {
    throw new OrderApiError(
      payload?.message ?? "The order could not be placed.",
      response.status,
    );
  }

  return payload.order;
}

/**
 * GET /api/v1/orders/:id - fetches one order (order details page).
 * Throws `OrderApiError` when the order cannot be loaded.
 */
export async function fetchOrder(id: string): Promise<Order> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/orders/${encodeURIComponent(id)}`,
  );

  const payload = await parsePayload(response);
  if (!response.ok || !payload?.order) {
    throw new OrderApiError(
      payload?.message ?? "The order could not be loaded.",
      response.status,
    );
  }

  return payload.order;
}
