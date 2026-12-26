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
  addWishlistItem,
  fetchWishlist,
  removeWishlistItem,
  type WishlistItemView,
  type WishlistView,
} from "@/lib/api/wishlist";

interface WishlistContextValue {
  /** Saved products (populated from the server on every read). */
  items: WishlistItemView[];
  /** Number of saved products — drives the header badge. */
  count: number;
  /** True while the initial load (or a refresh) is in flight. */
  loading: boolean;
  /** Human-readable message from the last failed load. */
  error: string | null;
  /**
   * True once the session state and the current account's wishlist
   * load have settled (immediately for anonymous visitors). Heart
   * buttons stay disabled until then so they never save/remove the
   * wrong way around.
   */
  hydrated: boolean;
  /** Whether a product is currently saved. */
  has: (productId: string) => boolean;
  /** Whether a save/remove request for this product is in flight. */
  isSaving: (productId: string) => boolean;
  /**
   * Saves a product. Resolves to `null` on success or the backend's
   * error message — the wishlist only changes after the server accepts.
   * Duplicate clicks on the same product are ignored while in flight.
   */
  addItem: (productId: string) => Promise<string | null>;
  /** Removes a saved product; resolves to `null` or an error message. */
  removeItem: (productId: string) => Promise<string | null>;
  /** Re-reads the wishlist from the server (error-state retry). */
  refresh: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

const EMPTY_ITEMS: WishlistItemView[] = [];

/**
 * Wishlist state for the whole app: the header badge, every heart icon
 * and the wishlist page all read this one source of truth, so saving a
 * product anywhere updates the UI everywhere at once.
 *
 * The server is authoritative — nothing is persisted locally, which
 * keeps the wishlist correct across devices and after a refresh. All
 * requests run through one queue so responses can never commit out of
 * order, and per-product pending flags ignore repeated clicks.
 */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, isPending } = useAuth();
  const userId = user?.id ?? null;
  const isCustomer = Boolean(userId && user?.role === "normal-user");

  const [items, setItems] = useState<WishlistItemView[]>(EMPTY_ITEMS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Account whose wishlist load has settled (null = none yet). */
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );

  /** Serialises every server round-trip (load + mutations + resets). */
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(
    <T,>(task: () => Promise<T>): Promise<T> => {
      const run = queueRef.current.then(task);
      queueRef.current = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    },
    [],
  );

  /**
   * Synchronous pending guard: `pendingIds` state can lag one tick
   * behind, so a rapid double-click would otherwise fire two requests.
   */
  const pendingRef = useRef<Set<string>>(new Set<string>());
  /** Account whose wishlist load has been requested (StrictMode-safe). */
  const requestedForRef = useRef<string | null>(null);
  /** Last account observed by the session effect (change detector). */
  const prevUserIdRef = useRef<string | null>(null);

  /** Applies a server wishlist view (the single way state changes). */
  const commit = useCallback((view: WishlistView) => {
    setItems(view.items);
    setError(null);
  }, []);

  /** Marks one product's request as in flight (or finished). */
  const setPending = useCallback((productId: string, pending: boolean) => {
    if (pending) pendingRef.current.add(productId);
    else pendingRef.current.delete(productId);
    setPendingIds((current) => {
      const next = new Set(current);
      if (pending) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }, []);

  /**
   * Loads the signed-in customer's wishlist from MongoDB. The whole
   * body runs inside the queue, so its `setState` calls happen in a
   * microtask — never synchronously inside an effect — and a load can
   * never interleave with a mutation or a sign-out reset.
   */
  const loadFromServer = useCallback(async (): Promise<void> => {
    if (!isCustomer || !userId) return;
    const expectedUserId = userId;
    await enqueue(async () => {
      setLoading(true);
      try {
        const view = await fetchWishlist();
        commit(view);
        return view;
      } catch (caught) {
        // A failed load must never leave another account's products on
        // screen (e.g. an account switch whose fetch was rejected).
        setItems(EMPTY_ITEMS);
        setError(
          caught instanceof Error && caught.message
            ? caught.message
            : "Your wishlist could not be loaded.",
        );
        throw caught;
      } finally {
        setLoading(false);
        setLoadedUserId(expectedUserId);
      }
    }).catch(() => undefined);
  }, [isCustomer, userId, enqueue, commit]);

  /**
   * Reacts to session changes only:
   * - sign-in → load that account's wishlist,
   * - sign-out / anonymous → clear the previous account's wishlist.
   *
   * The clear is queued (not applied synchronously) so it always lands
   * after any request already in flight — nothing from the previous
   * account can commit after it — and no `setState` runs directly in
   * the effect body.
   */
  useEffect(() => {
    if (isPending) return;
    if (prevUserIdRef.current === userId) return;
    prevUserIdRef.current = userId;

    if (!isCustomer || !userId) {
      // Anonymous or signed out: nothing to fetch. Re-arm the load so
      // signing back in (even as the same account) fetches fresh data.
      requestedForRef.current = null;
      void enqueue(async () => {
        pendingRef.current.clear();
        setItems(EMPTY_ITEMS);
        setError(null);
        setLoadedUserId(null);
        setPendingIds(new Set());
      }).catch(() => undefined);
      return;
    }

    if (requestedForRef.current === userId) return;
    requestedForRef.current = userId;
    void loadFromServer();
  }, [isPending, isCustomer, userId, enqueue, loadFromServer]);

  const runMutation = useCallback(
    async (
      productId: string,
      operation: () => Promise<WishlistView>,
    ): Promise<string | null> => {
      if (!isCustomer) {
        return "Please sign in to manage your wishlist.";
      }
      // Ignore repeated clicks while this product's request is running.
      if (pendingRef.current.has(productId)) return null;
      setPending(productId, true);
      try {
        const view = await enqueue(() => operation());
        commit(view);
        return null;
      } catch (caught) {
        return caught instanceof Error && caught.message
          ? caught.message
          : "Your wishlist could not be updated.";
      } finally {
        setPending(productId, false);
      }
    },
    [isCustomer, enqueue, commit, setPending],
  );

  const addItem = useCallback(
    (productId: string): Promise<string | null> =>
      runMutation(productId, () => addWishlistItem(productId)),
    [runMutation],
  );

  const removeItem = useCallback(
    (productId: string): Promise<string | null> =>
      runMutation(productId, () => removeWishlistItem(productId)),
    [runMutation],
  );

  const refresh = useCallback(async (): Promise<void> => {
    await loadFromServer();
  }, [loadFromServer]);

  const has = useCallback(
    (productId: string): boolean =>
      items.some((item) => item.productId === productId),
    [items],
  );

  const isSaving = useCallback(
    (productId: string): boolean => pendingIds.has(productId),
    [pendingIds],
  );

  const count = items.length;

  /**
   * Settled as soon as the session resolves: anonymous visitors have
   * nothing to fetch, and a customer is settled once their account's
   * load has completed (successfully or not).
   */
  const hydrated =
    !isPending && (!isCustomer || loadedUserId === userId);

  const value = useMemo(
    () => ({
      items,
      count,
      loading,
      error,
      hydrated,
      has,
      isSaving,
      addItem,
      removeItem,
      refresh,
    }),
    [
      items,
      count,
      loading,
      error,
      hydrated,
      has,
      isSaving,
      addItem,
      removeItem,
      refresh,
    ],
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}
