import { ApiError, apiFetch } from "@/lib/api/http";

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

/**
 * Fulfillment status of an order. Mirrors `OrderStatus` in
 * `orders.model.ts` — the store manager advances an order through these
 * states; `paymentStatus` is tracked separately and never set here.
 */
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready-for-delivery"
  | "out-for-delivery"
  | "delivered"
  | "cancelled";

/** Display labels for every fulfillment status. */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  "ready-for-delivery": "Ready for Delivery",
  "out-for-delivery": "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** The statuses a manager can pick from in the actions select. */
export const ORDER_STATUS_VALUES = Object.keys(
  ORDER_STATUS_LABELS,
) as OrderStatus[];

/**
 * Mirrors `ORDER_STATUS_TRANSITIONS` in the backend (which stays
 * authoritative): which statuses may follow the current one. Used to
 * offer only valid actions in the orders table.
 */
export const ORDER_STATUS_TRANSITIONS: Record<
  OrderStatus,
  readonly OrderStatus[]
> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["ready-for-delivery", "cancelled"],
  "ready-for-delivery": ["out-for-delivery", "cancelled"],
  "out-for-delivery": ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

/** Order as serialized by the Express API. */
export interface Order {
  _id: string;
  /** Human-readable id shown in the dashboard (e.g. GB-9F2C11AB). */
  orderNumber?: string;
  userId?: string | null;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerNotes?: string;
  storeId?: string | null;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  totalAmount: number;
  currency: string;
  paymentMethod: "cod" | "stripe";
  paymentStatus: "unpaid" | "paid" | "failed" | "cancelled";
  status: OrderStatus;
  stripeSessionId?: string | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Error thrown when the orders API rejects a request. */
export class OrderApiError extends ApiError {
  constructor(message: string, status: number) {
    super(message, status);
    this.name = "OrderApiError";
  }
}

/** Normalises any thrown value into an `OrderApiError`. */
const asOrderError = (error: unknown): OrderApiError => {
  if (error instanceof OrderApiError) return error;
  if (error instanceof ApiError) return new OrderApiError(error.message, error.status);
  if (error instanceof Error) return new OrderApiError(error.message, 0);
  return new OrderApiError("Something went wrong.", 0);
};

/**
 * POST /api/v1/orders - places the order with an initial `unpaid`
 * payment status and returns it (including the backend-calculated
 * totals) so the Stripe session can be created for that order id.
 */
export async function createOrder(input: CreateOrderInput): Promise<Order> {
  try {
    const payload = await apiFetch<{ order?: Order }>("/api/v1/orders", {
      method: "POST",
      body: input,
    });
    if (!payload.order) {
      throw new ApiError("The order could not be placed.", 500);
    }
    return payload.order;
  } catch (error) {
    throw asOrderError(error);
  }
}

/** Order as returned to its owning customer (with store + transaction info). */
export interface CustomerOrder extends Order {
  /** Store the order belongs to (joined from `stores`). */
  storeName: string | null;
  storeAddress: string | null;
  /** Stripe PaymentIntent id when paid online. */
  transactionId: string | null;
}

/**
 * GET /api/v1/orders/:id - fetches one order (order details page).
 * Throws `OrderApiError` when the order cannot be loaded.
 */
export async function fetchOrder(id: string): Promise<CustomerOrder> {
  try {
    const payload = await apiFetch<{ order?: CustomerOrder }>(
      `/api/v1/orders/${encodeURIComponent(id)}`,
      { cache: "no-store" },
    );
    if (!payload.order) {
      throw new ApiError("The order could not be loaded.", 404);
    }
    return payload.order;
  } catch (error) {
    throw asOrderError(error);
  }
}

/**
 * GET /api/v1/orders/mine - the signed-in customer's own orders,
 * newest first. Ownership comes from the verified session.
 */
export async function fetchCustomerOrders(): Promise<CustomerOrder[]> {
  try {
    const payload = await apiFetch<{ orders?: CustomerOrder[] }>(
      "/api/v1/orders/mine",
      { cache: "no-store" },
    );
    if (!payload.orders) {
      throw new ApiError("Your orders could not be loaded.", 500);
    }
    return payload.orders;
  } catch (error) {
    throw asOrderError(error);
  }
}

/**
 * PATCH /api/v1/orders/:id/cancel - cancels an eligible pending unpaid
 * order belonging to the signed-in customer.
 */
export async function cancelCustomerOrder(id: string): Promise<CustomerOrder> {
  try {
    const payload = await apiFetch<{ order?: CustomerOrder }>(
      `/api/v1/orders/${encodeURIComponent(id)}/cancel`,
      { method: "PATCH" },
    );
    if (!payload.order) {
      throw new ApiError("The order could not be cancelled.", 500);
    }
    return payload.order;
  } catch (error) {
    throw asOrderError(error);
  }
}

/**
 * GET /api/v1/orders/store/me - the signed-in store manager's orders,
 * newest first. Requires the manager session (attached by `apiFetch`).
 * Optional free-text `search` (customer name/phone) and `status` filter.
 */
export async function fetchStoreOrders(params?: {
  search?: string;
  status?: OrderStatus;
}): Promise<Order[]> {
  try {
    const payload = await apiFetch<{ orders?: Order[] }>(
      "/api/v1/orders/store/me",
      {
        query: { search: params?.search, status: params?.status },
      },
    );
    if (!payload.orders) {
      throw new ApiError("Orders could not be loaded.", 500);
    }
    return payload.orders;
  } catch (error) {
    throw asOrderError(error);
  }
}

/**
 * PATCH /api/v1/orders/:id/status - moves an order to the next
 * fulfillment status (manager only, own store only). The payment status
 * is never changed by this call. Throws `OrderApiError` when the
 * transition is not allowed.
 */
export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
): Promise<Order> {
  try {
    const payload = await apiFetch<{ order?: Order }>(
      `/api/v1/orders/${encodeURIComponent(id)}/status`,
      { method: "PATCH", body: { status } },
    );
    if (!payload.order) {
      throw new ApiError("The order status could not be updated.", 500);
    }
    return payload.order;
  } catch (error) {
    throw asOrderError(error);
  }
}
