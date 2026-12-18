"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Package, ShoppingCart, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/contexts/cart-context";
import { toast } from "@/components/ui/toast";
import { fetchProduct } from "@/lib/api/products";
import {
  BRAND_AMBER,
  categoryLabel,
  discountPercent,
  effectivePrice,
  formatPrice,
  isOutOfStock,
  unitLabel,
} from "@/lib/product-format";
import type { Product } from "@/lib/types";
import Image from "next/image";

interface ProductDetailsProps {
  id: string;
}

/** Full product page body: loads one product and renders its details. */
export function ProductDetails({ id }: ProductDetailsProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { addItem } = useCart();

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const next = await fetchProduct(id);
        if (!cancelled) setProduct(next);
      } catch (caught) {
        if (!cancelled) {
          setProduct(null);
          setError(
            caught instanceof Error
              ? caught.message
              : "The product could not be loaded.",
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
  }, [id]);

  const backLink = (
    <Link
      href="/shop"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      Back to Shop
    </Link>
  );

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        {backLink}
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="aspect-square rounded-2xl bg-muted" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-4 w-32 bg-muted" />
            <Skeleton className="h-9 w-3/4 bg-muted" />
            <Skeleton className="h-5 w-40 bg-muted" />
            <Skeleton className="h-8 w-32 bg-muted" />
            <Skeleton className="h-28 w-full rounded-2xl bg-muted" />
            <Skeleton className="h-11 w-44 rounded-xl bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col gap-6">
        {backLink}
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted px-6 py-14 text-center">
          <AlertTriangle
            aria-hidden="true"
            className="size-9 text-muted-foreground"
          />
          <div>
            <p className="font-semibold text-foreground">
              {error ?? "Product not found"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              This product may have been removed or the link is out of date.
            </p>
          </div>
          <Button
            render={<Link href="/shop" />}
            className="mt-2"
          >
            Browse products
          </Button>
        </div>
      </div>
    );
  }

  const discount = discountPercent(product);
  const outOfStock = isOutOfStock(product);
  const price = effectivePrice(product);

  const handleAddToCart = () => {
    addItem({
      productId: String(product._id),
      name: product.name,
      price,
      quantity: 1,
    });

    toast.add({
      type: "success",
      title: "Added to cart",
      description: `${product.name} is in your cart.`,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {backLink}

      <div className="grid gap-8 md:grid-cols-2">
        {/* Image */}
        <div className="flex aspect-square items-center justify-center rounded-2xl border border-border bg-muted p-8">
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              width={500}
              height={500}
              unoptimized
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <div className="flex size-32 items-center justify-center rounded-full bg-card">
              <Package
                aria-hidden="true"
                className="size-14 text-muted-foreground"
              />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          <p className="text-sm text-muted-foreground">
            {categoryLabel(product.category)}
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            {unitLabel(product.unit)}
          </p>

          <h1 className="mt-1 text-3xl font-bold text-foreground">
            {product.name}
          </h1>

          <div
            className="mt-3 flex items-center gap-0.5"
            aria-label="Rated 5 out of 5 stars"
          >
            {Array.from({ length: 5 }).map((_, index) => (
              <Star
                key={index}
                aria-hidden="true"
                className="size-5"
                style={{ color: BRAND_AMBER, fill: BRAND_AMBER }}
              />
            ))}
          </div>

          <div className="mt-4 flex items-baseline gap-3">
            {discount !== null ? (
              <span className="text-lg text-muted-foreground line-through">
                {formatPrice(product.price)}
              </span>
            ) : null}
            <span className="text-3xl font-extrabold text-foreground">
              {formatPrice(price)}
            </span>
            {discount !== null ? (
              <span
                className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-foreground"
                style={{ backgroundColor: BRAND_AMBER }}
              >
                -{discount}% OFF
              </span>
            ) : null}
          </div>

          <p
            className={
              outOfStock
                ? "mt-3 text-sm font-semibold text-destructive"
                : "mt-3 text-sm font-semibold text-primary"
            }
          >
            {outOfStock ? "Out of Stock" : `In Stock · ${product.stock} available`}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              onClick={handleAddToCart}
              disabled={outOfStock}
              className="gap-2 rounded-xl px-6"
            >
              <ShoppingCart aria-hidden="true" className="size-4" />
              {outOfStock ? "Unavailable" : "Add to Cart"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
