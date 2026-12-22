"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/contexts/auth-context";
import {
  addCartItem,
  fetchCart,
  removeCartItem as removeCartItemApi,
  replaceCartItems,
  setCartItemQuantity,
  type CartView,
} from "@/lib/api/cart";
import type { CartItem } from "@/lib/types";

/**
 * Server persistence state of the cart:
 * - "local"    guest browsing - localStorage only, never sent anywhere;
 * - "syncing"  a server round-trip is in flight;
 * - "synced"   MongoDB matches what is on screen;
 * - "error"    the last server sync failed (the cart page offers a retry).
 */
export type CartSyncState = "local" | "syncing" | "synced" | "error";

interface CartContextValue {
  items: CartItem[];
  count: number;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  /**
   * Removes only the quantities that belonged to a paid order, so items
   * the customer added afterwards are preserved. Called by the payment
   * success page after the backend confirms the payment - never before.
   */
  removeOrderedItems: (
    ordered: Array<{ productId: string; quantity: number }>,
  ) => void;
  clearCart: () => void;
  /** Server sync status (see `CartSyncState`). */
  syncState: CartSyncState;
  /** Human-readable error message from the last failed server sync. */
  syncError: string | null;
  /** True once initial local restore (and customer server hydrate) has finished. */
  hydrated: boolean;
  /**
   * Re-reads the cart from the server (used when the cart page opens
   * and after a failed sync). Resolves once the queue has caught up.
   */
  refresh: () => Promise<void>;
  /**
   * Server-validated quantity change (signed-in customers). Resolves to
   * `null` on success or the backend's error message (e.g. stock limit)
   * - the local cart is only updated after the server accepts.
   */
  changeQuantity: (
    productId: string,
    quantity: number,
  ) => Promise<string | null>;
  /** Server-backed removal; resolves to `null` or an error message. */
  removeItemAsync: (productId: string) => Promise<string | null>;
}

const CartContext = createContext<CartContextValue | null>(null);

/**
 * The cart must survive full page loads - Stripe Checkout navigates away
 * from the app and back - so state is mirrored into localStorage. The
 * server-rendered markup always starts empty and the stored cart is
 * restored right after hydration (no mismatched markup).
 *
 * Signed-in customers additionally sync to MongoDB through the
 * `/api/v1/carts` API: every mutation is queued, so responses commit
 * in order and the local cart can never race itself.
 */
const CART_STORAGE_KEY = "greenbasket.cart.v1";

const EMPTY_CART: CartItem[] = [];

const isCartItem = (value: unknown): value is CartItem => {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Partial<CartItem>;
  return (
    typeof entry.productId === "string" &&
    typeof entry.name === "string" &&
    typeof entry.price === "number" &&
    typeof entry.quantity === "number"
  );
};

/** Reads the persisted cart defensively - corrupt data never breaks the app. */
const readStoredCart = (): CartItem[] => {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY_CART;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_CART;
    const items = parsed.filter(isCartItem);
    return items.length > 0 ? items : EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
};

/** Mirrors the cart into localStorage (best effort - quota/private mode). */
const writeStoredCart = (items: CartItem[]): void => {
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    }
  } catch {
    // Storage unavailable: the in-memory cart still works for this page.
  }
};

/** Server view -> the display shape used everywhere in the client. */
const toCartItems = (view: CartView): CartItem[] =>
  view.items.map((item) => {
    const entry: CartItem = {
      productId: item.productId,
      name: item.name,
      // `price` is what the customer pays; `regularPrice` only when a
      // discount applies, mirroring the product page's addItem payload.
      price: item.discountPrice ?? item.price,
      quantity: item.quantity,
      image: item.image,
      unit: item.unit,
      stock: item.stock,
      isAvailable: item.isAvailable,
      storeId: item.storeId ?? undefined,
      storeName: item.storeName ?? undefined,
    };
    if (item.discountPrice !== undefined) entry.regularPrice = item.price;
    return entry;
  });

/** The only cart data the backend ever accepts: ids and quantities. */
const toServerItems = (
  items: CartItem[],
): Array<{ productId: string; quantity: number }> =>
  items.map((item) => ({ productId: item.productId, quantity: item.quantity }));

/**
 * Shopping cart state. The navbar badge reads `count`, which is always
 * derived from the items in the cart (never hardcoded).
 *
 * Mutations read the latest items through a ref so every callback stays
 * stable (the payment success page calls `removeOrderedItems` long after
 * this provider first rendered).
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isPending } = useAuth();
  const userId = user?.id ?? null;
  const isCustomer = Boolean(userId && user?.role === "normal-user");

  const [items, setItems] = useState<CartItem[]>(EMPTY_CART);
  const itemsRef = useRef<CartItem[]>(EMPTY_CART);
  const [syncState, setSyncState] = useState<CartSyncState>("local");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  /**
   * Serialises every server round-trip. Fire-and-forget mutations,
   * awaited cart-page operations and full refreshes all run through
   * this queue, so responses can never commit out of order.
   */
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(
    (task: () => Promise<CartView>): Promise<CartView> => {
      const run = queueRef.current.then(task);
      queueRef.current = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    },
    [],
  );

  /** One hydrate per signed-in customer account (re-armed after sign-out). */
  const hydratedForRef = useRef<string | null>(null);
  /** Remembers the previously signed-in account id to detect sign-out. */
  const prevUserIdRef = useRef<string | null>(null);

  /** Persists then applies a new cart (all local mutations go through here). */
  const commit = useCallback((next: CartItem[]) => {
    itemsRef.current = next;
    writeStoredCart(next);
    setItems(next);
  }, []);

  // Restore the persisted cart once, after the client takes over.
  useEffect(() => {
    const stored = readStoredCart();
    if (stored.length > 0) {
      itemsRef.current = stored;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setItems(stored);
    }
    setHydrated(true);
  }, []);

  // Clear local cart on sign-out so items never leak across accounts.
  useEffect(() => {
    if (isPending) return;
    if (prevUserIdRef.current && !userId) {
      hydratedForRef.current = null;
      commit(EMPTY_CART);
      setSyncState("local");
      setSyncError(null);
    }
    prevUserIdRef.current = userId;
  }, [isPending, userId, commit]);

  /**
   * Full server reconciliation: the server view wins for products it
   * knows, and local-only lines (added before signing in) are pushed
   * up so nothing disappears. Runs inside the queue, so it can never
   * interleave with another mutation.
   */
  const syncFromServer = useCallback(async (): Promise<void> => {
    if (!isCustomer) return;
    await enqueue(async () => {
      setSyncState("syncing");
      setSyncError(null);
      try {
        // Snapshot BEFORE the round-trip: a line added while the request
        // is in flight already has its own queued mutation, so pushing it
        // up here would double-count it on the server.
        const before = itemsRef.current;
        const view = await fetchCart();
        const serverIds = new Set(view.items.map((item) => item.productId));
        const localOnly = before.filter((item) => !serverIds.has(item.productId));

        let merged = view;
        if (localOnly.length > 0) {
          merged = await replaceCartItems([
            ...toServerItems(toCartItems(view)),
            ...toServerItems(localOnly),
          ]);
        }
        // Keep anything added/updated while the request was in flight —
        // those mutations are still queued behind this task and will land
        // server-side, so dropping them here would wipe the cart badge.
        const mergedItems = toCartItems(merged);
        const live = itemsRef.current;
        const next = mergedItems.map((item) => {
          const current = live.find((entry) => entry.productId === item.productId);
          return current && current.quantity > item.quantity ? current : item;
        });
        for (const item of live) {
          if (!next.some((entry) => entry.productId === item.productId)) {
            next.push(item);
          }
        }
        commit(next);
        setSyncState("synced");
        setSyncError(null);
        return merged;
      } catch (error) {
        setSyncState("error");
        setSyncError(
          error instanceof Error && error.message
            ? error.message
            : "Your cart could not be synced with the server.",
        );
        throw error;
      }
    }).catch(() => undefined);
  }, [isCustomer, enqueue, commit]);

  // Load the signed-in customer's cart from MongoDB once per account.
  useEffect(() => {
    if (isPending) return;
    if (!isCustomer || !userId) return;
    if (hydratedForRef.current === userId) return;
    hydratedForRef.current = userId;
    // Queued (microtask) - never mutates state synchronously here.
    void syncFromServer();
  }, [isPending, isCustomer, userId, syncFromServer]);

  /**
   * Fire-and-forget server op: the local commit already happened, the
   * server is reconciled in the background. Failures are remembered via
   * `syncState` and healed by the next refresh.
   */
  const persistSilently = useCallback(
    (op: () => Promise<CartView>) => {
      void enqueue(async () => {
        try {
          const view = await op();
          setSyncState("synced");
          setSyncError(null);
          return view;
        } catch (error) {
          setSyncState("error");
          setSyncError(
            error instanceof Error && error.message
              ? error.message
              : "Your cart could not be saved to the server.",
          );
          throw error;
        }
      }).catch(() => undefined);
    },
    [enqueue],
  );

  const removeItem = useCallback(
    (productId: string) => {
      commit(itemsRef.current.filter((entry) => entry.productId !== productId));
      if (!isCustomer) return; // guests / non-customers keep local only
      persistSilently(() => removeCartItemApi(productId));
    },
    [commit, isCustomer, persistSilently],
  );

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        removeItem(productId);
        return;
      }
      commit(
        itemsRef.current.map((entry) =>
          entry.productId === productId ? { ...entry, quantity } : entry,
        ),
      );
      if (!isCustomer) return;
      persistSilently(() => setCartItemQuantity(productId, quantity));
    },
    [commit, isCustomer, persistSilently, removeItem],
  );

  const addItem = useCallback(
    (item: CartItem) => {
      const current = itemsRef.current;
      const existing = current.find(
        (entry) => entry.productId === item.productId,
      );
      const next = existing
        ? current.map((entry) =>
            entry.productId === item.productId
              ? { ...entry, quantity: entry.quantity + item.quantity }
              : entry,
          )
        : [...current, item];
      commit(next);
      if (!isCustomer) return;
      // Server-side increment (queued after any pending hydrate, so the
      // server's base quantity is always the one we expect).
      persistSilently(() => addCartItem(item.productId, item.quantity));
    },
    [commit, isCustomer, persistSilently],
  );

  const removeOrderedItems = useCallback(
    (ordered: Array<{ productId: string; quantity: number }>) => {
      const reductions = new Map(
        ordered.map((entry) => [entry.productId, entry.quantity]),
      );
      const applyReductions = (source: CartItem[]) =>
        source
          .map((entry) => {
            const used = reductions.get(entry.productId);
            if (!used) return entry;
            return { ...entry, quantity: entry.quantity - used };
          })
          .filter((entry) => entry.quantity > 0);

      if (!isCustomer) {
        commit(applyReductions(itemsRef.current));
        return;
      }

      // Read the authoritative server cart first inside the queue so a
      // redirect landing on /payment/success before hydrate finishes can
      // never overwrite the server cart with an empty array.
      void enqueue(async () => {
        try {
          const latest = await fetchCart();
          const remaining = applyReductions(toCartItems(latest));
          const updated = await replaceCartItems(toServerItems(remaining));
          commit(toCartItems(updated));
          setSyncState("synced");
          setSyncError(null);
          return updated;
        } catch (error) {
          commit(applyReductions(itemsRef.current));
          setSyncState("error");
          setSyncError(
            error instanceof Error && error.message
              ? error.message
              : "Your cart could not be updated after checkout.",
          );
          throw error;
        }
      }).catch(() => undefined);
    },
    [commit, isCustomer, enqueue],
  );

  const clearCart = useCallback(() => {
    commit(EMPTY_CART);
    if (!isCustomer) return;
    persistSilently(() => replaceCartItems([]));
  }, [commit, isCustomer, persistSilently]);

  const changeQuantity = useCallback(
    async (productId: string, quantity: number): Promise<string | null> => {
      if (quantity <= 0) {
        removeItem(productId);
        return null;
      }
      if (!isCustomer) {
        // Guest: local only, nothing to validate against.
        commit(
          itemsRef.current.map((entry) =>
            entry.productId === productId ? { ...entry, quantity } : entry,
          ),
        );
        return null;
      }
      try {
        // Server is authoritative: the local cart only changes once the
        // backend has confirmed availability and stock.
        const view = await enqueue(() =>
          setCartItemQuantity(productId, quantity),
        );
        commit(toCartItems(view));
        setSyncState("synced");
        setSyncError(null);
        return null;
      } catch (error) {
        return error instanceof Error && error.message
          ? error.message
          : "The quantity could not be updated.";
      }
    },
    [isCustomer, enqueue, commit, removeItem],
  );

  const removeItemAsync = useCallback(
    async (productId: string): Promise<string | null> => {
      if (!isCustomer) {
        commit(itemsRef.current.filter((entry) => entry.productId !== productId));
        return null;
      }
      try {
        const view = await enqueue(() => removeCartItemApi(productId));
        commit(toCartItems(view));
        setSyncState("synced");
        setSyncError(null);
        return null;
      } catch (error) {
        return error instanceof Error && error.message
          ? error.message
          : "The product could not be removed.";
      }
    },
    [isCustomer, enqueue, commit],
  );

  const refresh = useCallback(async () => {
    await syncFromServer();
  }, [syncFromServer]);

  const count = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      count,
      addItem,
      removeItem,
      setQuantity,
      removeOrderedItems,
      clearCart,
      syncState,
      syncError,
      hydrated,
      refresh,
      changeQuantity,
      removeItemAsync,
    }),
    [
      items,
      count,
      addItem,
      removeItem,
      setQuantity,
      removeOrderedItems,
      clearCart,
      syncState,
      syncError,
      hydrated,
      refresh,
      changeQuantity,
      removeItemAsync,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
