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

import type { CartItem } from "@/lib/types";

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
}

const CartContext = createContext<CartContextValue | null>(null);

/**
 * The cart must survive full page loads - Stripe Checkout navigates away
 * from the app and back - so state is mirrored into localStorage. The
 * server-rendered markup always starts empty and the stored cart is
 * restored right after hydration (no mismatched markup).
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

/**
 * Shopping cart state. The navbar badge reads `count`, which is always
 * derived from the items in the cart (never hardcoded).
 *
 * Mutations read the latest items through a ref so every callback stays
 * stable (the payment success page calls `removeOrderedItems` long after
 * this provider first rendered).
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(EMPTY_CART);
  const itemsRef = useRef<CartItem[]>(EMPTY_CART);

  /** Persists then applies a new cart (all mutations go through here). */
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
  }, []);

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
    },
    [commit],
  );

  const removeItem = useCallback(
    (productId: string) => {
      commit(
        itemsRef.current.filter((entry) => entry.productId !== productId),
      );
    },
    [commit],
  );

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        commit(
          itemsRef.current.filter((entry) => entry.productId !== productId),
        );
        return;
      }
      commit(
        itemsRef.current.map((entry) =>
          entry.productId === productId ? { ...entry, quantity } : entry,
        ),
      );
    },
    [commit],
  );

  const removeOrderedItems = useCallback(
    (ordered: Array<{ productId: string; quantity: number }>) => {
      const reductions = new Map(
        ordered.map((entry) => [entry.productId, entry.quantity]),
      );
      const next = itemsRef.current
        .map((entry) => {
          const used = reductions.get(entry.productId);
          if (!used) return entry;
          return { ...entry, quantity: entry.quantity - used };
        })
        .filter((entry) => entry.quantity > 0);
      commit(next);
    },
    [commit],
  );

  const clearCart = useCallback(() => commit(EMPTY_CART), [commit]);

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
    }),
    [items, count, addItem, removeItem, setQuantity, removeOrderedItems, clearCart],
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
