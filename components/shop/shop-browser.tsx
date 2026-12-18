"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Package, RotateCcw } from "lucide-react";

import { CategoryFilter, type CategoryOption } from "@/components/shop/category-filter";
import { Pagination } from "@/components/shop/pagination";
import { ProductCard, ProductCardSkeleton } from "@/components/shop/product-card";
import { Button } from "@/components/ui/button";
import { fetchProducts } from "@/lib/api/products";
import { categories } from "@/lib/data/categories";
import { categoryLabel } from "@/lib/product-format";
import type { Product } from "@/lib/types";

/** Products shown per page — 3 columns × 3 rows. */
const PAGE_SIZE = 9;

interface ShopBrowserProps {
  /** Category slug picked up from `/shop?category=…`, if present. */
  initialCategory?: string;
}

/**
 * Client-side shop: loads every product once, then filters by category and
 * paginates in memory (9 products per page, 3-card grid).
 */
export function ShopBrowser({ initialCategory }: ShopBrowserProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState(initialCategory ?? "all");
  const [page, setPage] = useState(1);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const next = await fetchProducts();
        if (!cancelled) setProducts(next);
      } catch (caught) {
        if (!cancelled) {
          setProducts([]);
          setError(
            caught instanceof Error
              ? caught.message
              : "Products could not be loaded.",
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
  }, [reloadKey]);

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
      { slug: "all", label: "All" },
      ...[...known, ...extra].map((slug) => ({
        slug,
        label: categoryLabel(slug),
      })),
    ];
  }, [products]);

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

  return (
    <div className="flex flex-col gap-6">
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
              ? "No products"
              : `Showing ${rangeStart}–${rangeEnd} of ${filtered.length} products`}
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
              Products could not be loaded
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          </div>
          <Button
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-2 gap-2"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            Try again
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted px-6 py-14 text-center">
          <Package aria-hidden="true" className="size-9 text-muted-foreground" />
          <div>
            <p className="font-semibold text-foreground">
              {category === "all"
                ? "No products yet"
                : `No products in ${categoryLabel(category)}`}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {category === "all"
                ? "Fresh groceries will appear here as soon as stores add them."
                : "Try another category to keep browsing."}
            </p>
          </div>
          {showReset && (
            <Button
              onClick={() => handleCategoryChange("all")}
              className="mt-2"
            >
              Show all products
            </Button>
          )}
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
