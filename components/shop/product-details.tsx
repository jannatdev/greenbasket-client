"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import {
  AlertTriangle,
  Loader2,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Store as StoreIcon,
  Star,
} from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { useCart } from "@/contexts/cart-context";
import { loginUrlFor } from "@/lib/auth-redirect";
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
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";

interface ProductDetailsProps {
  id: string;
}

/** Home → Products → Product Details, shared by every state below. */
function Breadcrumbs() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href="/" />}>Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href="/shop" />}>Products</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Product Details</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/** Full product page body: loads one product and renders its details. */
export function ProductDetails({ id }: ProductDetailsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isPending: sessionPending } = useAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Load the product referenced by the URL.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const next = await fetchProduct(id);
        if (!cancelled) {
          setProduct(next);
          setQuantity(1);
        }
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

  // Protected page: anonymous visitors go to login and come back here.
  useEffect(() => {
    if (sessionPending || user) return;
    router.replace(loginUrlFor(pathname));
  }, [sessionPending, user, router, pathname]);

  // Session still resolving — keep the loading state to avoid a redirect flash.
  if (sessionPending) {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs />
        <DetailsSkeleton />
      </div>
    );
  }

  // Redirecting to /login?redirect=/shop/<id>.
  if (!user) {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs />
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted px-6 py-14 text-center">
          <Loader2
            aria-hidden="true"
            className="size-6 animate-spin text-primary"
          />
          <div>
            <p className="font-semibold text-foreground">
              Log in to view this product
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Taking you to the login page — you&apos;ll return here right
              after.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs />
        <DetailsSkeleton />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs />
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
  const maxQuantity = Math.max(1, product.stock);
  const selectedQuantity = Math.min(quantity, maxQuantity);

  const handleAddToCart = () => {
    if (outOfStock) return;

    try {
      addItem({
        productId: product._id,
        name: product.name,
        price,
        quantity: selectedQuantity,
        image: product.image,
        unit: product.unit,
      });

      toast.add({
        type: "success",
        title: "Added to cart",
        description: `${selectedQuantity} × ${product.name} added to your cart.`,
      });

      setQuantity(1);
    } catch {
      toast.add({
        type: "error",
        title: "Could not add to cart",
        description: "Something went wrong while updating your cart. Try again.",
      });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs />

      <div className="grid gap-8 md:grid-cols-2">
        {/* Left: product image */}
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

        {/* Right: information + add to cart */}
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

          {/* Price: struck-through regular price + highlighted discount price */}
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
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

          {/* Stock availability */}
          <p
            className={
              outOfStock
                ? "mt-3 text-sm font-semibold text-destructive"
                : "mt-3 text-sm font-semibold text-primary"
            }
          >
            {outOfStock
              ? "Out of Stock"
              : `In Stock · ${product.stock} available`}
          </p>

          <Separator className="my-5" />

          {/* Description */}
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Description
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </div>

          {/* Store information */}
          <div className="mt-5 rounded-2xl border border-border bg-muted p-4">
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Store
            </h2>
            {product.store ? (
              <div className="mt-3 flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <StoreIcon aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                    {product.store.storeName}
                    <Badge
                      variant="outline"
                      className={
                        product.store.isActive === false
                          ? "border-transparent bg-destructive/10 text-destructive"
                          : "border-transparent bg-accent text-accent-foreground"
                      }
                    >
                      {product.store.isActive === false
                        ? "Inactive"
                        : "Active store"}
                    </Badge>
                  </p>
                  {product.store.address ? (
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {product.store.address}
                    </p>
                  ) : null}
                  {product.store.description ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {product.store.description}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Store information isn&apos;t linked to this product yet.
              </p>
            )}
          </div>

          {/* Quantity + Add to cart */}
          <div className="mt-6">
            <p className="text-sm font-medium text-foreground">Quantity</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-xl border border-border bg-card">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={outOfStock || selectedQuantity <= 1}
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                  className="flex size-10 items-center justify-center rounded-l-xl text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                >
                  <Minus aria-hidden="true" className="size-4" />
                </button>
                <span
                  aria-live="polite"
                  className="w-10 text-center text-sm font-semibold tabular-nums"
                >
                  {selectedQuantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={outOfStock || selectedQuantity >= maxQuantity}
                  onClick={() =>
                    setQuantity((current) =>
                      Math.min(maxQuantity, current + 1),
                    )
                  }
                  className="flex size-10 items-center justify-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                >
                  <Plus aria-hidden="true" className="size-4" />
                </button>
              </div>

              <Button
                onClick={handleAddToCart}
                disabled={outOfStock}
                className="h-10 flex-1 gap-2 rounded-xl bg-primary px-8 text-primary-foreground hover:bg-primary/90 sm:flex-none"
              >
                <ShoppingCart aria-hidden="true" className="size-4" />
                {outOfStock ? "Out of Stock" : "Add to Cart"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Two-column placeholder shown while the product (or session) loads. */
function DetailsSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Skeleton className="aspect-square rounded-2xl bg-muted" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-32 bg-muted" />
        <Skeleton className="h-9 w-3/4 bg-muted" />
        <Skeleton className="h-5 w-40 bg-muted" />
        <Skeleton className="h-8 w-32 bg-muted" />
        <Skeleton className="h-28 w-full rounded-2xl bg-muted" />
        <Skeleton className="h-24 w-full rounded-2xl bg-muted" />
        <Skeleton className="h-11 w-44 rounded-xl bg-muted" />
      </div>
    </div>
  );
}
