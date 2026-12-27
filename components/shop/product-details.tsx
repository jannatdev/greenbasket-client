"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Store as StoreIcon,
  Star,
} from "lucide-react";

import { useCart } from "@/contexts/cart-context";
import { fetchProduct } from "@/lib/api/products";
import {
  BRAND_AMBER,
  discountPercent,
  effectivePrice,
  formatPrice,
  isOutOfStock,
} from "@/lib/product-format";
import { useCategoryLabel, useUnitLabel } from "@/lib/i18n/product-labels";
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
import { WishlistButton } from "@/components/wishlist/wishlist-button";

interface ProductDetailsProps {
  id: string;
}

/** Home → Products → Product Details, shared by every state below. */
function Breadcrumbs() {
  const t = useTranslations("shop");

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href="/" />}>
            {t("details.home")}
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href="/shop" />}>
            {t("details.products")}
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{t("details.current")}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/**
 * Suspense fallback for `/shop/[id]` — rendered by the server page while
 * the dynamic `id` segment streams in.
 */
export function ProductDetailsLoading() {
  const t = useTranslations("shop");

  return <p className="text-sm text-muted-foreground">{t("page.loadingProduct")}</p>;
}

/** Full product page body: loads one product and renders its details. */
export function ProductDetails({ id }: ProductDetailsProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const t = useTranslations("shop");
  const categoryLabel = useCategoryLabel();
  const unitLabel = useUnitLabel();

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
              : t("details.loadFallback"),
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

  // Product pages are public: anyone can browse and add to cart, and the
  // login requirement is enforced at checkout (only signed-in customers
  // can place an order).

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
              {error ?? t("details.notFound")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("details.notFoundHint")}
            </p>
          </div>
          <Button
            render={<Link href="/shop" />}
            className="mt-2"
          >
            {t("common.browseProducts")}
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
        // Keep the regular price so checkout can show the discount the
        // server will calculate for the order.
        regularPrice: product.price,
        quantity: selectedQuantity,
        image: product.image,
        unit: product.unit,
        stock: product.stock,
        isAvailable: product.isAvailable,
        storeId: product.storeId ?? product.store?._id,
        storeName: product.store?.storeName,
      });

      toast.add({
        type: "success",
        title: t("details.addedToCart"),
        description: t("details.addedToCartDescription", {
          quantity: selectedQuantity,
          name: product.name,
        }),
      });

      setQuantity(1);

      // Continue to the payment step right away: the checkout page shows
      // the cart summary, the delivery form and the payment method
      // (COD / Stripe). Signed-out visitors are sent to login first and
      // come back to this same checkout page.
      router.push("/dashboard/customer/checkout");
    } catch {
      toast.add({
        type: "error",
        title: t("details.addToCartErrorTitle"),
        description: t("details.addToCartErrorDescription"),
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

          <div className="mt-1 flex items-start justify-between gap-3">
            <h1 className="text-3xl font-bold text-foreground">
              {product.name}
            </h1>
            {/* Save for later — filled heart once the product is saved. */}
            <WishlistButton product={product} size="md" />
          </div>

          <div
            className="mt-3 flex items-center gap-0.5"
            aria-label={t("common.ratingAriaLabel")}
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
                {t("common.discountBadge", { discount })}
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
              ? t("common.outOfStock")
              : t("details.inStockCount", { count: product.stock })}
          </p>

          <Separator className="my-5" />

          {/* Description */}
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {t("details.description")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </div>

          {/* Store information */}
          <div className="mt-5 rounded-2xl border border-border bg-muted p-4">
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t("details.store")}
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
                        ? t("details.inactive")
                        : t("details.activeStore")}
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
                {t("details.noStoreInfo")}
              </p>
            )}
          </div>

          {/* Quantity + Add to cart */}
          <div className="mt-6">
            <p className="text-sm font-medium text-foreground">
              {t("details.quantity")}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-xl border border-border bg-card">
                <button
                  type="button"
                  aria-label={t("details.decreaseQuantity")}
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
                  aria-label={t("details.increaseQuantity")}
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
                {outOfStock ? t("common.outOfStock") : t("details.addToCart")}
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
