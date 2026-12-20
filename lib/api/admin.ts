import { ApiError, apiFetch } from "@/lib/api/http";

export interface DashboardOverviewStats {
  totalCustomers: number;
  totalStoreManagers: number;
  totalStores: number;
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  totalRevenue: number;
}

export interface AdminManager {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isActive: boolean;
  storeId: string | null;
  storeName: string | null;
  storeSlug: string | null;
  createdAt: string | null;
}

export type AdminTransactionStatus = "paid" | "pending" | "failed" | "cancelled";

export interface AdminTransaction {
  id: string;
  transactionId: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  currency: string;
  status: AdminTransactionStatus;
  paymentMethod: "stripe" | "cod";
  paymentDate: string;
}

export interface AdminTransactionList {
  items: AdminTransaction[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Formats platform revenue in Bangladeshi Taka (BDT / ৳). */
export const formatBDT = (amount: number): string =>
  `৳${new Intl.NumberFormat("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;

/** GET /api/v1/dashboard/overview — admin-only aggregation stats. */
export async function fetchDashboardOverview(): Promise<DashboardOverviewStats> {
  const payload = await apiFetch<{ data?: DashboardOverviewStats }>(
    "/api/v1/dashboard/overview",
    { cache: "no-store" },
  );
  if (!payload.data) {
    throw new ApiError("Dashboard statistics could not be loaded.", 500);
  }
  return payload.data;
}

/** GET /api/v1/admin/managers — registered store managers with store info. */
export async function fetchStoreManagers(params?: {
  search?: string;
  status?: "all" | "active" | "inactive";
}): Promise<AdminManager[]> {
  const payload = await apiFetch<{ data?: AdminManager[] }>(
    "/api/v1/admin/managers",
    {
      cache: "no-store",
      query: {
        search: params?.search,
        status: params?.status && params.status !== "all" ? params.status : undefined,
      },
    },
  );
  if (!payload.data) {
    throw new ApiError("Store managers could not be loaded.", 500);
  }
  return payload.data;
}

/** PATCH /api/v1/admin/managers/:id/status — activate or deactivate a manager. */
export async function updateStoreManagerStatus(
  id: string,
  isActive: boolean,
): Promise<AdminManager> {
  const payload = await apiFetch<{ data?: AdminManager }>(
    `/api/v1/admin/managers/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: { isActive },
    },
  );
  if (!payload.data) {
    throw new ApiError("Manager status could not be updated.", 500);
  }
  return payload.data;
}

/** GET /api/v1/admin/transactions — paginated transactions with server filters. */
export async function fetchAdminTransactions(params?: {
  status?: "all" | "paid" | "unpaid" | "pending" | "failed" | "cancelled";
  search?: string;
  page?: number;
  limit?: number;
}): Promise<AdminTransactionList> {
  const payload = await apiFetch<{ data?: AdminTransactionList }>(
    "/api/v1/admin/transactions",
    {
      cache: "no-store",
      query: {
        status:
          params?.status && params.status !== "all" ? params.status : undefined,
        search: params?.search,
        page: params?.page,
        limit: params?.limit,
      },
    },
  );
  if (!payload.data) {
    throw new ApiError("Transactions could not be loaded.", 500);
  }
  return payload.data;
}
