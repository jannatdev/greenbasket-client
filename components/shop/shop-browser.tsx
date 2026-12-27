"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle, MapPin, Package, RotateCcw, SearchX, Store } from "lucide-react";

import { CategoryFilter, type CategoryOption } from "@/components/shop/category-filter";
import { Pagination } from "@/components/shop/pagination";
import { ProductCard, ProductCardSkeleton } from "@/components/shop/product-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchProducts } from "@/lib/api/products";
import { fetchStore } from "@/lib/api/stores";
import { categories } from "@/lib/data/categories";
import { useCategoryLabel } from "@/lib/i18n/product-labels";
import type { Product, Store as StoreDoc } from "@/lib/types";

/** Products shown per page — 3 columns × 3 rows. */
const PAGE_SIZE = 9;

/** Page header for `/shop` — lives here so it can render in the active language. */
export function ShopPageHeader() {
  const t = useTranslations("shop");

  return (
    <header className="mb-6 flex flex-col gap-2">
      <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
        {t("page.title")}
      </h1>
      <p className="text-sm text-muted-foreground sm:text-base">
        {t("page.subtitle")}
      </p>
    </header>
  );
}

interface ShopBrowserProps {
  /** Category slug picked up from `/shop?category=…`, if present. */
  initialCategory?: string;
  /** Store id or slug picked up from `/shop?store=…`, if present. */
  initialStore?: string;
  /** Search term picked up from `/shop?q=…`, if present. */
  initialSearch?: string;
}

/**
 * Client-side shop: loads every product once, then filters by category/search
 * and paginates in memory (9 products per page, 3-card grid).
 * With `initialStore` the listing is scoped to that one store's public
 * shop and a store header (image, name, description) is shown above it.
 */
export function ShopBrowser({
  initialCategory,
  initialStore,
  initialSearch,
}: ShopBrowserProps) {
  const t = useTranslations("shop");
  const categoryLabel = useCategoryLabel();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState(initialCategory ?? "all");
  const [page, setPage] = useState(1);
  const gridRef = useRef<HTMLDivElement>(null);

  const [store, setStore] = useState<StoreDoc | null>(null);
  const [storeError, setStoreError] = useState<string | null>(null);
  const [storeLoading, setStoreLoading] = useState(Boolean(initialStore));

  // Public store profile for `/shop?store=…` (independent of any session).
  // Without a store param the defaults already hold: no banner, no error.
  // `storeLoading` starts as `Boolean(initialStore)`, so no synchronous
  // setState is needed here.
  useEffect(() => {
    if (!initialStore) return;

    let cancelled = false;

    void (async () => {
      try {
        const next = await fetchStore(initialStore);
        if (!cancelled) setStore(next);
      } catch (caught) {
        if (!cancelled) {
          setStore(null);
          setStoreError(
            caught instanceof Error
              ? caught.message
              : t("browser.storeFetchFallback"),
          );
        }
      } finally {
        if (!cancelled) setStoreLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialStore]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const next = await fetchProducts(
          initialStore || initialSearch
            ? { store: initialStore, search: initialSearch }
            : undefined,
        );
        if (!cancelled) setProducts(next);
      } catch (caught) {
        if (!cancelled) {
          setProducts([]);
          setError(
            caught instanceof Error
              ? caught.message
              : t("browser.loadFallback"),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [reloadKey, initialStore, initialSearch]);

  /**
   * Every category is always listed (plus any unknown slug found on a
   * product), so the filter never depends on what happens to be in stock.
   */
  const categoryOptions = useMemo<CategoryOption[]>(() => {
    const known = categories.map((entry) => entry.slug);
    const extra = [
      ...new Set(
        products
          .map((product) => product.category)
          .filter((slug) => !known.includes(slug)),
      ),
    ];

    return [
      { slug: "all", label: t("filter.all") },
      ...[...known, ...extra].map((slug) => ({
        slug,
        label: categoryLabel(slug),
      })),
    ];
  }, [products, categoryLabel, t]);

  const filtered = useMemo(
    () =>
      category === "all"
        ? products
        : products.filter((product) => product.category === category),
    [products, category],
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const rangeStart = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, filtered.length);

  // Changing the category always starts back at page 1.
  const handleCategoryChange = (slug: string) => {
    setCategory(slug);
    setPage(1);
  };

  const handlePageChange = (next: number) => {
    setPage(next);
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const showReset =
    !loading && !error && category !== "all" && categoryOptions.length > 1;

  // `/shop?store=…` pointed at an id/slug that does not exist.
  const storeNotFound =
    Boolean(initialStore) && !storeLoading && store === null && storeError !== null;

  if (storeNotFound) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted px-6 py-14 text-center">
        <Store aria-hidden="true" className="size-9 text-muted-foreground" />
        <div>
          <p className="font-semibold text-foreground">
            {t("browser.storeNotFound")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {storeError ?? t("browser.storeNotFoundMessage")}
          </p>
        </div>
        <Link
          href="/shop"
          className={buttonVariants({ className: "mt-2 gap-2" })}
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          {t("common.browseAllProducts")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Store header for the per-store public shop. */}
      {storeLoading ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <Skeleton className="h-32 w-full bg-muted sm:h-40" />
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-6 w-48 bg-muted" />
            <Skeleton className="h-4 w-72 max-w-full bg-muted" />
          </div>
        </div>
      ) : store ? (
        <section className="overflow-hidden rounded-2xl border border-primary/30 bg-card">
          <div className="relative h-32 w-full bg-muted sm:h-40">
            {store.image ? (
              <Image
                src={store.image}
                alt={t("browser.storeBannerAlt", { name: store.storeName })}
                fill
                unoptimized
                sizes="(max-width: 1200px) 100vw, 1200px"
                className="object-cover"
              />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center">
                <Store aria-hidden="true" className="size-10 text-muted-foreground" />
              </span>
            )}
          </div>
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="grid gap-1">
              <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <Store aria-hidden="true" className="size-5 text-primary" />
                {store.storeName}
              </h2>
              {store.description ? (
                <p className="max-w-2xl text-sm text-muted-foreground">
                  {store.description}
                </p>
              ) : null}
              {store.address ? (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                  {store.address}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {store.isActive ? (
                <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600" variant="outline">
                  {t("browser.openForOrders")}
                </Badge>
              ) : (
                <Badge variant="outline">
                  {t("browser.temporarilyClosed")}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground">
                {loading ? "…" : t("browser.productCount", { count: filtered.length })}
              </span>
            </div>
          </div>
        </section>
      ) : null}

      {/* Toolbar: category pills + result count */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryFilter
          options={categoryOptions}
          active={category}
          onChange={handleCategoryChange}
        />
        {!loading && !error && (
          <p className="shrink-0 text-sm text-muted-foreground">
            {filtered.length === 0
              ? initialSearch
                ? t("browser.noMatches")
                : t("browser.noProducts")
              : t("browser.showing", {
                  start: rangeStart,
                  end: rangeEnd,
                  total: filtered.length,
                })}
          </p>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted px-6 py-14 text-center">
          <AlertTriangle aria-hidden="true" className="size-9 text-muted-foreground" />
          <div>
            <p className="font-semibold text-foreground">
              {t("browser.loadErrorTitle")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          </div>
          <Button
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-2 gap-2"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {t("common.tryAgain")}
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted px-6 py-14 text-center">
          {initialSearch ? (
            <SearchX aria-hidden="true" className="size-9 text-muted-foreground" />
          ) : (
            <Package aria-hidden="true" className="size-9 text-muted-foreground" />
          )}
          <div>
            <p className="font-semibold text-foreground">
              {category === "all"
                ? initialSearch
                  ? t("browser.emptySearchTitle", { query: initialSearch })
                  : initialStore
                    ? t("browser.emptyStoreTitle")
                    : t("browser.emptyNoneTitle")
                : t("browser.emptyCategoryTitle", {
                    category: categoryLabel(category),
                  })}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {category === "all"
                ? initialSearch
                  ? t("browser.emptySearchHint")
                  : initialStore
                    ? t("browser.emptyStoreHint")
                    : t("browser.emptyNoneHint")
                : t("browser.emptyCategoryHint")}
            </p>
          </div>
          {initialSearch ? (
            <Link
              href="/shop"
              className={buttonVariants({ className: "mt-2 gap-2" })}
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              {t("common.browseAllProducts")}
            </Link>
          ) : showReset ? (
            <Button
              onClick={() => handleCategoryChange("all")}
              className="mt-2"
            >
              {t("common.showAllProducts")}
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div
            ref={gridRef}
            className="grid scroll-mt-28 grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3"
          >
            {visible.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          <Pagination
            page={currentPage}
            pageCount={pageCount}
            onChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
}
