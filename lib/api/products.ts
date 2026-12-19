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
 * Wraps a network-level failure (API not running, wrong host, blocked by
 * the browser…) with an actionable message instead of the bare
 * "fetch failed" the shop page would otherwise display.
 */
const networkError = (path: string, caught: unknown): ProductApiError => {
  const detail =
    caught instanceof Error && caught.message
      ? caught.message
      : "network error";
  return new ProductApiError(
    `Could not reach the GreenBasket API at ${API_BASE_URL}${path} (${detail}). ` +
      "Start the backend with `npm run dev` inside greenbasket-server, then retry.",
    0,
  );
};

/** Performs a GET request, converting transport failures into ProductApiError. */
const getJson = async (path: string): Promise<Response> => {
  try {
    return await fetch(`${API_BASE_URL}${path}`);
  } catch (caught) {
    throw networkError(path, caught);
  }
};

/**
 * POST /api/v1/products — creates a product and returns it.
 * Throws `ProductApiError` when the server rejects the payload.
 */
export async function createProduct(input: ProductInput): Promise<Product> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch (caught) {
    throw networkError("/api/v1/products", caught);
  }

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
  const path = `/api/v1/products/${encodeURIComponent(id)}`;
  const response = await getJson(path);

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

  const response = await getJson(`/api/v1/products${suffix}`);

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
