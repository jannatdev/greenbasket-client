import { ApiError, API_BASE_URL, apiFetch } from "@/lib/api/http";
import type { Product } from "@/lib/types";

// Re-exported so existing imports (`product-form`, `payment`) keep working.
export { API_BASE_URL };

/** Payload accepted by POST /api/v1/products. */
export interface ProductInput {
  name: string;
  description: string;
  category: string;
  unit: string;
  price: number;
  discountPrice?: number;
  stock: number;
  isAvailable: boolean;
  image?: string;
}

/** Error thrown when the products API rejects a request. */
export class ProductApiError extends ApiError {
  constructor(message: string, status: number) {
    super(message, status);
    this.name = "ProductApiError";
  }
}

/** Normalises any thrown value into a `ProductApiError`. */
const asProductError = (error: unknown): ProductApiError => {
  if (error instanceof ProductApiError) return error;
  if (error instanceof ApiError) return new ProductApiError(error.message, error.status);
  if (error instanceof Error) return new ProductApiError(error.message, 0);
  return new ProductApiError("Something went wrong.", 0);
};

/**
 * POST /api/v1/products — creates a product in the signed-in manager's
 * own store (the session token is attached by `apiFetch`).
 * Throws `ProductApiError` when the server rejects the payload.
 */
export async function createProduct(input: ProductInput): Promise<Product> {
  try {
    const payload = await apiFetch<{ product?: Product }>("/api/v1/products", {
      method: "POST",
      body: input,
    });
    if (!payload.product) {
      throw new ApiError("The product could not be saved.", 500);
    }
    return payload.product;
  } catch (error) {
    throw asProductError(error);
  }
}

/**
 * PATCH /api/v1/products/:id — updates a product in the signed-in
 * manager's own store (the full payload replaces the editable fields).
 * Throws `ProductApiError` when the server rejects the payload.
 */
export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<Product> {
  try {
    const payload = await apiFetch<{ product?: Product }>(
      `/api/v1/products/${encodeURIComponent(id)}`,
      { method: "PATCH", body: input },
    );
    if (!payload.product) {
      throw new ApiError("The product could not be updated.", 500);
    }
    return payload.product;
  } catch (error) {
    throw asProductError(error);
  }
}

/**
 * DELETE /api/v1/products/:id — removes a product from the signed-in
 * manager's own store.
 * Throws `ProductApiError` when the product cannot be deleted.
 */
export async function deleteProduct(id: string): Promise<void> {
  try {
    await apiFetch(`/api/v1/products/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  } catch (error) {
    throw asProductError(error);
  }
}

/**
 * GET /api/v1/products/:id — fetches one product by its id.
 * Throws `ProductApiError` when the product cannot be loaded.
 */
export async function fetchProduct(id: string): Promise<Product> {
  try {
    const payload = await apiFetch<{ product?: Product }>(
      `/api/v1/products/${encodeURIComponent(id)}`,
      { auth: false },
    );
    if (!payload.product) {
      throw new ApiError("The product could not be loaded.", 404);
    }
    return payload.product;
  } catch (error) {
    throw asProductError(error);
  }
}

/**
 * GET /api/v1/products — fetches products, newest first.
 * - `category` / `search`: shared filters,
 * - `store`: public shop scoped to one store (id or slug),
 * - `mine`: the signed-in manager's own store, including products that
 *   are toggled off (requires a session; handled by the server).
 */
export async function fetchProducts(params?: {
  category?: string;
  search?: string;
  store?: string;
  mine?: boolean;
}): Promise<Product[]> {
  try {
    const isManagerScope = Boolean(params?.mine);
    const payload = await apiFetch<{ products?: Product[] }>(
      "/api/v1/products",
      {
        auth: isManagerScope,
        cache: "no-store",
        query: {
          category: params?.category,
          search: params?.search,
          store: params?.store,
          mine: isManagerScope ? "1" : undefined,
        },
      },
    );
    if (!payload.products) {
      throw new ApiError("Products could not be loaded.", 500);
    }
    return payload.products;
  } catch (error) {
    throw asProductError(error);
  }
}
