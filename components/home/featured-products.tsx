"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Package,
  Star,
} from "lucide-react";

import { fetchProducts } from "@/lib/api/products";
import type { Product } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
} from "@/components/ui/carousel";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { FeaturedProductCard } from "@/components/home/featured-product-card";
import { cn } from "cn";

/**
 * How many products the homepage carousel shows. The public listing
 * endpoint returns every available product at once, so the section caps
 * the DOM to a reasonable number of cards.
 */
const FEATURED_LIMIT = 12;

/**
 * Shared slide widths: ~1.25 cards on mobile (peek of the next card to
 * hint at swiping), 2 on `sm`, 3 on `md` and 5 on `lg` — matching the
 * reference layout (5 across on desktop).
 */
const ITEM_WIDTHS = "basis-[80%] sm:basis-1/2 md:basis-1/3 lg:basis-1/5";

/**
 * The product model has no `featured` flag, so the section reuses the
 * existing public listing (the server already filters to available
 * products and joins the store) and selects with data it already has:
 * limited-time offers first, then newest arrivals.
 */
const selectFeatured = (products: Product[]): Product[] =>
  products
    .filter((product) => product.isAvailable)
    .sort((a, b) => {
      const dealFirst =
        Number(Boolean(b.discountPrice)) - Number(Boolean(a.discountPrice));
      if (dealFirst !== 0) return dealFirst;
      // ISO dates sort chronologically as strings; guard against any
      // malformed value so the comparator never returns NaN.
      return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
    })
    .slice(0, FEATURED_LIMIT);

/**
 * Circular Previous/Next buttons in the section header. Disabled when
 * there is nothing left to scroll in that direction.
 */
function CarouselNav() {
  const { scrollPrev, scrollNext, canScrollPrev, canScrollNext } =
    useCarousel();

  return (
    <div className="flex shrink-0 items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        aria-label="Previous products"
        disabled={!canScrollPrev}
        onClick={scrollPrev}
        className="size-10 rounded-full bg-card text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-40"
      >
        <ChevronLeft aria-hidden="true" className="size-5" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Next products"
        disabled={!canScrollNext}
        onClick={scrollNext}
        className="size-10 rounded-full bg-card text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-40"
      >
        <ChevronRight aria-hidden="true" className="size-5" />
      </Button>
    </div>
  );
}

/**
 * Loading placeholder that mirrors the real carousel's slide widths so
 * the layout does not jump when products arrive.
 */
export function FeaturedProductsSkeleton() {
  return (
    <div className="flex gap-4 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className={cn("min-w-0 shrink-0 grow-0", ITEM_WIDTHS)}
        >
          <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-4">
            <div className="flex h-40 items-center justify-center rounded-xl bg-muted/60">
              <Skeleton className="size-24 rounded-full bg-muted" />
            </div>
            <Skeleton className="mt-4 h-3 w-16 rounded-full bg-muted" />
            <Skeleton className="mt-2 h-5 w-3/4 rounded-full bg-muted" />
            <Skeleton className="mt-2 h-3 w-1/2 rounded-full bg-muted" />
            <Skeleton className="mt-4 h-6 w-28 rounded-full bg-muted" />
            <Skeleton className="mt-4 h-9 w-full rounded-xl bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Homepage "Featured Products" section: heading + subtitle + circular
 * arrows on the right, and a responsive horizontal carousel of real
 * products from `GET /api/v1/products`.
 */
export function FeaturedProducts() {
  const reduceMotion = useReducedMotion() ?? false;
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const list = await fetchProducts();
        if (cancelled) return;
        setProducts(selectFeatured(list));
      } catch (caught) {
        if (cancelled) return;
        setProducts([]);
        setError(
          caught instanceof Error && caught.message
            ? caught.message
            : "Featured products could not be loaded.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <motion.section
      aria-label="Featured products"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduceMotion ? 0 : 0.5, ease: "easeOut" }}
      className="mx-auto w-full max-w-[1200px] px-4 pt-10"
    >
      <Carousel opts={{ align: "start", loop: false }} className="w-full">
        {/* Heading with the decorative star + arrows aligned right. */}
        <div className="flex items-center justify-between gap-4">
          <h2 className="flex min-w-0 items-center gap-2 text-xl font-bold text-foreground sm:text-3xl">
            Featured <span className="text-primary">Products</span>
            <Star
              aria-hidden="true"
              className="size-4 shrink-0 fill-orange-500 text-orange-500 sm:size-5"
            />
          </h2>
          <CarouselNav />
        </div>

        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Discover Our Handpicked Selection Of Top-Rated And Trending Items.
          Limited Time Offers And Exclusive Deals Await!
        </p>

        <div className="mt-6">
          {loading ? (
            <FeaturedProductsSkeleton />
          ) : error ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/50 px-6 py-12 text-center">
              <AlertTriangle
                aria-hidden="true"
                className="size-8 text-muted-foreground"
              />
              <div>
                <p className="font-semibold text-foreground">{error}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Please check your connection and try again.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setReloadKey((key) => key + 1)}
                className="mt-1 gap-2 rounded-full"
              >
                Retry
              </Button>
            </div>
          ) : products.length === 0 ? (
            <Empty className="border border-dashed bg-muted/40 py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Package aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle className="text-base">
                  No featured products yet
                </EmptyTitle>
                <EmptyDescription>
                  Fresh deals are on the way — check back soon for handpicked
                  picks and exclusive offers.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <CarouselContent>
              {products.map((product) => (
                <CarouselItem key={product._id} className={ITEM_WIDTHS}>
                  <FeaturedProductCard product={product} />
                </CarouselItem>
              ))}
            </CarouselContent>
          )}
        </div>
      </Carousel>
    </motion.section>
  );
}
