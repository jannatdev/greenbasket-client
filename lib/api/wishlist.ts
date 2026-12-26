import { ApiError, apiFetch } from "@/lib/api/http";

/**
 * One saved product as returned by the Express wishlist API
 * (`/api/v1/wishlist`). Product data is joined from MongoDB on every
 * read, so prices/stock/store always reflect the current catalogue.
 */
export interface WishlistItemView {
  productId: string;
  name: string;
  image: string;
  /** Category slug, e.g. "fruits" (see `lib/data/categories.ts`). */
  category: string;
  unit: string;
  /** Regular (undiscounted) unit price. */
  price: number;
  /** Discounted unit price when the product currently has one. */
  discountPrice?: number;
  /** Remaining stock — the UI must never sell more than this. */
  stock: number;
  isAvailable: boolean;
  storeId: string | null;
  storeName: string | null;
}

/** The customer's wishlist with populated product information. */
export interface WishlistView {
  items: WishlistItemView[];
  /** Number of saved products (distinct, existing products). */
  count: number;
}

/** Unwraps the `{ success, wishlist }` payload of every endpoint. */
const unwrap = (payload: { wishlist?: WishlistView }): WishlistView => {
  if (!payload.wishlist) {
    throw new ApiError("Your wishlist could not be loaded.", 500);
  }
  return payload.wishlist;
};

/** GET /api/v1/wishlist - the signed-in customer's wishlist. */
export async function fetchWishlist(): Promise<WishlistView> {
  return unwrap(await apiFetch<{ wishlist?: WishlistView }>("/api/v1/wishlist"));
}

/**
 * POST /api/v1/wishlist/:productId - saves a product. The backend
 * verifies the product exists and ignores duplicates, so the call is
 * idempotent.
 */
export async function addWishlistItem(productId: string): Promise<WishlistView> {
  return unwrap(
    await apiFetch<{ wishlist?: WishlistView }>(
      `/api/v1/wishlist/${encodeURIComponent(productId)}`,
      { method: "POST" },
    ),
  );
}

/**
 * DELETE /api/v1/wishlist/:productId - removes one saved product.
 * Removing a product that is already gone is a server-side no-op.
 */
export async function removeWishlistItem(
  productId: string,
): Promise<WishlistView> {
  return unwrap(
    await apiFetch<{ wishlist?: WishlistView }>(
      `/api/v1/wishlist/${encodeURIComponent(productId)}`,
      { method: "DELETE" },
    ),
  );
}

/** DELETE /api/v1/wishlist - clears the entire wishlist. */
export async function clearWishlist(): Promise<WishlistView> {
  return unwrap(
    await apiFetch<{ wishlist?: WishlistView }>("/api/v1/wishlist", {
      method: "DELETE",
    }),
  );
}
