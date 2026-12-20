import { ApiError, apiFetch } from "@/lib/api/http";

/**
 * One cart line as returned by the Express cart API
 * (`/api/v1/carts`). Prices/stock/store are joined from MongoDB on
 * every read, so the client never trusts its own copy for validation.
 */
export interface CartItemView {
  productId: string;
  name: string;
  image: string;
  unit: string;
  /** Regular (undiscounted) unit price. */
  price: number;
  /** Discounted unit price when the product currently has one. */
  discountPrice?: number;
  quantity: number;
  /** Effective unit price * quantity. */
  subtotal: number;
  /** Remaining stock — the UI must never sell more than this. */
  stock: number;
  isAvailable: boolean;
  storeId: string | null;
  storeName: string | null;
}

/** The customer's cart with server-calculated totals. */
export interface CartView {
  items: CartItemView[];
  /** Sum of item quantities (not the number of distinct lines). */
  totalCount: number;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  totalAmount: number;
}

/** Unwraps the `{ success, cart }` payload of every cart endpoint. */
const unwrap = (payload: { cart?: CartView }): CartView => {
  if (!payload.cart) {
    throw new ApiError("Your cart could not be loaded.", 500);
  }
  return payload.cart;
};

/** GET /api/v1/carts - the signed-in customer's cart (items + totals). */
export async function fetchCart(): Promise<CartView> {
  return unwrap(await apiFetch<{ cart?: CartView }>("/api/v1/carts"));
}

/**
 * POST /api/v1/carts/items - adds a product or increments its
 * quantity. The backend validates availability and stock.
 */
export async function addCartItem(
  productId: string,
  quantity: number,
): Promise<CartView> {
  return unwrap(
    await apiFetch<{ cart?: CartView }>("/api/v1/carts/items", {
      method: "POST",
      body: { productId, quantity },
    }),
  );
}

/**
 * PATCH /api/v1/carts/items/:productId - sets an item's quantity
 * (1..stock). Throws `ApiError` when the stock check fails.
 */
export async function setCartItemQuantity(
  productId: string,
  quantity: number,
): Promise<CartView> {
  return unwrap(
    await apiFetch<{ cart?: CartView }>(
      `/api/v1/carts/items/${encodeURIComponent(productId)}`,
      { method: "PATCH", body: { quantity } },
    ),
  );
}

/** DELETE /api/v1/carts/items/:productId - removes one product. */
export async function removeCartItem(productId: string): Promise<CartView> {
  return unwrap(
    await apiFetch<{ cart?: CartView }>(
      `/api/v1/carts/items/${encodeURIComponent(productId)}`,
      { method: "DELETE" },
    ),
  );
}

/**
 * PUT /api/v1/carts - replaces the whole cart (used to reconcile the
 * local cart after sign-in and to drop ordered lines in bulk).
 */
export async function replaceCartItems(
  items: Array<{ productId: string; quantity: number }>,
): Promise<CartView> {
  return unwrap(
    await apiFetch<{ cart?: CartView }>("/api/v1/carts", {
      method: "PUT",
      body: { items },
    }),
  );
}
