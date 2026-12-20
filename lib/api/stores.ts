import { apiFetch } from "@/lib/api/http";
import type { Store } from "@/lib/types";

/** Payload accepted by PATCH /api/v1/stores/mine (all fields optional). */
export interface StoreUpdateInput {
  storeName?: string;
  description?: string;
  address?: string;
  phone?: string;
  image?: string;
  isActive?: boolean;
}

interface StorePayload {
  success?: boolean;
  store?: Store;
}

/**
 * GET /api/v1/stores/mine — the signed-in manager's store.
 * The store is created (and legacy products linked) on first call.
 * Throws `ApiError` when the session is missing or the API is down.
 */
export async function fetchMyStore(): Promise<Store> {
  const payload = await apiFetch<StorePayload>("/api/v1/stores/mine");
  if (!payload.store) {
    throw new Error("Your store could not be loaded.");
  }
  return payload.store;
}

/**
 * PATCH /api/v1/stores/mine — updates the manager's own store.
 * Returns the persisted store document as saved by the server.
 */
export async function updateMyStore(
  patch: StoreUpdateInput,
): Promise<Store> {
  const payload = await apiFetch<StorePayload>("/api/v1/stores/mine", {
    method: "PATCH",
    body: patch,
  });
  if (!payload.store) {
    throw new Error("Your store could not be saved.");
  }
  return payload.store;
}

/**
 * GET /api/v1/stores/:idOrSlug — public store profile used by the
 * per-store shop page (no authentication required).
 */
export async function fetchStore(idOrSlug: string): Promise<Store> {
  const payload = await apiFetch<StorePayload>(
    `/api/v1/stores/${encodeURIComponent(idOrSlug)}`,
    { auth: false, cache: "no-store" },
  );
  if (!payload.store) {
    throw new Error("Store not found.");
  }
  return payload.store;
}
