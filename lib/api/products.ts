import type { Product } from "@/lib/types";

/** Backend API base URL (Express server). */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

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
  storeId?: string;
}

interface ApiErrorPayload {
  success?: boolean;
  message?: string;
}

/** Error thrown when the products API rejects a request. */
export class ProductApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ProductApiError";
  }
}

/**
 * POST /api/v1/products — creates a product and returns it.
 * Throws `ProductApiError` when the server rejects the payload.
 */
export async function createProduct(input: ProductInput): Promise<Product> {
  const response = await fetch(`${API_BASE_URL}/api/v1/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const payload = (await response.json().catch(() => null)) as
    | (ApiErrorPayload & { product?: Product })
    | null;

  if (!response.ok || !payload?.product) {
    throw new ProductApiError(
      payload?.message ?? "The product could not be saved.",
      response.status,
    );
  }

  return payload.product;
}

/**
 * GET /api/v1/products/:id — fetches one product by its id.
 * Throws `ProductApiError` when the product cannot be loaded.
 */
export async function fetchProduct(id: string): Promise<Product> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/products/${encodeURIComponent(id)}`,
  );

  const payload = (await response.json().catch(() => null)) as
    | (ApiErrorPayload & { product?: Product })
    | null;

  if (!response.ok || !payload?.product) {
    throw new ProductApiError(
      payload?.message ?? "The product could not be loaded.",
      response.status,
    );
  }

  return payload.product;
}

/**
 * GET /api/v1/products — fetches products, newest first.
 * Optional category slug and name search filters.
 */
export async function fetchProducts(params?: {
  category?: string;
  search?: string;
}): Promise<Product[]> {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.search) query.set("search", params.search);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  const response = await fetch(`${API_BASE_URL}/api/v1/products${suffix}`);

  const payload = (await response.json().catch(() => null)) as
    | (ApiErrorPayload & { products?: Product[] })
    | null;

  if (!response.ok || !payload?.products) {
    throw new ProductApiError(
      payload?.message ?? "Products could not be loaded.",
      response.status,
    );
  }

  return payload.products;
}
