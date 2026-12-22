import { ApiError, apiFetch } from "@/lib/api/http";
import type { OrderStatus } from "@/lib/api/orders";

/**
 * Dashboard statistics endpoints. Every value is computed by MongoDB
 * aggregation pipelines on the server (`dashboard.service.ts`), so the
 * client only ever renders what the API returns — nothing is counted or
 * totalled in the browser.
 */

/** Stats on the store manager overview page (assigned store only). */
export interface ManagerOverviewStats {
  totalProducts: number;
  availableProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalSales: number;
}

/** Order stats on the customer overview page (own orders only). */
export interface CustomerOverviewStats {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
}

/** One row of a dashboard "Recent orders" table. */
export interface DashboardRecentOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: "unpaid" | "paid" | "failed" | "cancelled";
  totalAmount: number;
  /** Distinct product lines in the order. */
  itemCount: number;
  /** Total units across every line. */
  quantity: number;
  /** Present on the store manager overview only. */
  customerName?: string;
  /** Present on the customer overview only (joined from `stores`). */
  storeName: string | null;
  createdAt: string;
}

/** Unwraps the standard `{ success, data }` statistics payload. */
const fetchStats = async <T>(path: string, message: string): Promise<T> => {
  const payload = await apiFetch<{ data?: T }>(path, { cache: "no-store" });
  if (payload.data === undefined || payload.data === null) {
    throw new ApiError(message, 500);
  }
  return payload.data;
};

/** GET /api/v1/dashboard/manager — store-scoped inventory + order stats. */
export function fetchManagerOverview(): Promise<ManagerOverviewStats> {
  return fetchStats<ManagerOverviewStats>(
    "/api/v1/dashboard/manager",
    "Store statistics could not be loaded.",
  );
}

/** GET /api/v1/dashboard/customer — the customer's own order stats. */
export function fetchCustomerOverview(): Promise<CustomerOverviewStats> {
  return fetchStats<CustomerOverviewStats>(
    "/api/v1/dashboard/customer",
    "Order statistics could not be loaded.",
  );
}

/** GET /api/v1/dashboard/customer/recent-orders — latest orders (default 5). */
export async function fetchRecentCustomerOrders(
  limit = 5,
): Promise<DashboardRecentOrder[]> {
  const data = await fetchStats<DashboardRecentOrder[]>(
    `/api/v1/dashboard/customer/recent-orders?limit=${limit}`,
    "Recent orders could not be loaded.",
  );
  if (!Array.isArray(data)) {
    throw new ApiError("Recent orders could not be loaded.", 500);
  }
  return data;
}

/** GET /api/v1/dashboard/manager/recent-orders — latest store orders. */
export async function fetchRecentStoreOrders(
  limit = 5,
): Promise<DashboardRecentOrder[]> {
  const data = await fetchStats<DashboardRecentOrder[]>(
    `/api/v1/dashboard/manager/recent-orders?limit=${limit}`,
    "Recent orders could not be loaded.",
  );
  if (!Array.isArray(data)) {
    throw new ApiError("Recent orders could not be loaded.", 500);
  }
  return data;
}
