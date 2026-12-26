import Link from "next/link";
import { Package, Star, Store } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { cn } from "cn";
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

interface ProductCardProps {
  product: Product;
}

/**
 * Product card for the shop grid, following the reference layout and the
 * GreenBasket theme tokens (`--primary`, `--card`, `--muted`, …):
 * status row → image → category/unit → name → rating → price → View Details.
 */
export function ProductCard({ product }: ProductCardProps) {
  const discount = discountPercent(product);
  const outOfStock = isOutOfStock(product);
  const price = effectivePrice(product);

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-primary/30 bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      {/* Status row: discount pill (left) + availability + wishlist heart
          (right). The heart is a client component; this card stays a
          server component because every prop it passes is serializable. */}
      <div className="flex items-start justify-between gap-2">
        <div>
          {discount !== null ? (
            <span
              className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold text-foreground"
              style={{ backgroundColor: BRAND_AMBER }}
            >
              -{discount}% OFF
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={cn(
              "border-transparent text-[11px] font-semibold",
              outOfStock
                ? "bg-destructive/10 text-destructive"
                : "bg-accent text-accent-foreground",
            )}
          >
            {outOfStock ? "Out of Stock" : "In Stock"}
          </Badge>
          <WishlistButton product={product} />
        </div>
      </div>

      {/* Product image, centered in the upper half of the card. */}
      <div className="my-4 flex h-36 items-center justify-center sm:h-40">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            loading="lazy"
            width={400}
            height={300}
            unoptimized
            className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-24 items-center justify-center rounded-full bg-muted">
            <Package
              aria-hidden="true"
              className="size-10 text-muted-foreground"
            />
          </div>
        )}
      </div>

      {/* Category + unit metadata. */}
      <p className="text-sm text-muted-foreground">
        {categoryLabel(product.category)}
        <span aria-hidden="true" className="mx-1.5">
          ·
        </span>
        {unitLabel(product.unit)}
      </p>

      {/* Store the product belongs to (when linked). */}
      {product.store ? (
        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <Store aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
          <span className="line-clamp-1">{product.store.storeName}</span>
        </p>
      ) : null}

      {/* Product name. */}
      <h3 className="mt-1 line-clamp-2 text-lg font-bold text-foreground">
        {product.name}
      </h3>

      {/* Rating — five stars in the deep yellow of the site's buttons. */}
      <div
        className="mt-2 flex items-center gap-0.5"
        aria-label="Rated 5 out of 5 stars"
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            aria-hidden="true"
            className="size-4"
            style={{ color: BRAND_AMBER, fill: BRAND_AMBER }}
          />
        ))}
      </div>

      {/* Price: struck-through original next to the bold discounted price. */}
      <div className="mt-3 flex items-baseline gap-2">
        {discount !== null ? (
          <span className="text-sm text-muted-foreground line-through">
            {formatPrice(product.price)}
          </span>
        ) : null}
        <span className="text-xl font-extrabold text-foreground">
          {formatPrice(price)}
        </span>
      </div>

      {/* CTA */}
      <Link
        href={`/shop/${product._id}`}
        className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        View Details
      </Link>
    </article>
  );
}

/** Skeleton shown while the shop grid is loading. */
export function ProductCardSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <Skeleton className="h-5 w-16 rounded-full bg-muted" />
        <Skeleton className="h-5 w-16 rounded-full bg-muted" />
      </div>
      <div className="my-4 flex h-36 items-center justify-center sm:h-40">
        <Skeleton className="size-24 rounded-full bg-muted" />
      </div>
      <Skeleton className="h-4 w-24 bg-muted" />
      <Skeleton className="mt-2 h-5 w-4/5 bg-muted" />
      <Skeleton className="mt-3 h-4 w-28 bg-muted" />
      <Skeleton className="mt-3 h-6 w-24 bg-muted" />
      <Skeleton className="mt-4 h-10 w-full rounded-xl bg-muted" />
    </div>
  );
}
