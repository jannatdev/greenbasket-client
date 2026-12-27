"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Package, ShoppingCart, Store, Trash2 } from "lucide-react";

import { useCart } from "@/contexts/cart-context";
import { useWishlist } from "@/contexts/wishlist-context";
import {
  BRAND_AMBER,
  discountPercent,
  formatPrice,
  isOutOfStock,
} from "@/lib/product-format";
import { useCategoryLabel, useUnitLabel } from "@/lib/i18n/product-labels";
import type { WishlistItemView } from "@/lib/api/wishlist";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { cn } from "cn";

interface WishlistCardProps {
  item: WishlistItemView;
}

/**
 * One saved product on the wishlist page: image → category/store →
 * name → regular + discounted price → stock → Add to Cart / Remove.
 *
 * Add to Cart goes through the shared cart context (the same code path
 * as every other Add to Cart button), so the header cart badge updates
 * immediately and signed-in customers are synced to the server. The
 * product stays in the wishlist unless the customer removes it.
 */
export function WishlistCard({ item }: WishlistCardProps) {
  const { addItem } = useCart();
  const { removeItem, isSaving } = useWishlist();
  const t = useTranslations("shop");
  const categoryLabel = useCategoryLabel();
  const unitLabel = useUnitLabel();

  const discount = discountPercent(item);
  const outOfStock = isOutOfStock(item);
  const price = item.discountPrice ?? item.price;
  const removing = isSaving(item.productId);

  const handleAddToCart = () => {
    // Never sell something that is toggled off or out of stock — the
    // cart API re-validates availability and stock server-side too.
    if (outOfStock) {
      toast.add({
        type: "error",
        title: t("wishlist.unavailableTitle"),
        description: t("wishlist.unavailableDescription", { name: item.name }),
      });
      return;
    }

    try {
      addItem({
        productId: item.productId,
        name: item.name,
        price,
        // Keep the regular price so checkout can show the discount the
        // server will calculate for the order.
        regularPrice: item.price,
        quantity: 1,
        image: item.image,
        unit: item.unit,
        stock: item.stock,
        isAvailable: item.isAvailable,
        storeId: item.storeId ?? undefined,
        storeName: item.storeName ?? undefined,
      });

      toast.add({
        type: "success",
        title: t("details.addedToCart"),
        description: t("wishlist.addedToCartDescription", { name: item.name }),
      });
    } catch {
      toast.add({
        type: "error",
        title: t("details.addToCartErrorTitle"),
        description: t("details.addToCartErrorDescription"),
      });
    }
  };

  const handleRemove = async () => {
    const failure = await removeItem(item.productId);
    if (failure !== null) {
      toast.add({
        type: "error",
        title: t("wishlist.removeErrorTitle"),
        description: failure,
      });
      return;
    }
    toast.add({
      type: "success",
      title: t("wishlist.removedTitle"),
      description: t("wishlist.removedDescription", { name: item.name }),
    });
  };

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-primary/30 bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      {/* Status row: discount pill (left) + wishlist heart (right). */}
      <div className="flex items-start justify-between gap-2">
        <div>
          {discount !== null ? (
            <span
              className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold text-foreground"
              style={{ backgroundColor: BRAND_AMBER }}
            >
              {t("common.discountBadge", { discount })}
            </span>
          ) : null}
        </div>
        <WishlistButton
          product={{ _id: item.productId, name: item.name }}
        />
      </div>

      {/* Product image, linking to the details page. */}
      <Link
        href={`/shop/${item.productId}`}
        aria-label={t("wishlist.viewProductAria", { name: item.name })}
        className="my-4 flex h-36 items-center justify-center sm:h-40"
      >
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            loading="lazy"
            width={400}
            height={300}
            unoptimized
            className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="flex size-24 items-center justify-center rounded-full bg-muted">
            <Package
              aria-hidden="true"
              className="size-10 text-muted-foreground"
            />
          </span>
        )}
      </Link>

      {/* Category + unit metadata. */}
      <p className="text-sm text-muted-foreground">
        {categoryLabel(item.category)}
        <span aria-hidden="true" className="mx-1.5">
          ·
        </span>
        {unitLabel(item.unit)}
      </p>

      {/* Store the product belongs to (when linked). */}
      {item.storeName ? (
        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <Store aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
          <span className="line-clamp-1">{item.storeName}</span>
        </p>
      ) : null}

      {/* Product name. */}
      <h3 className="mt-1 line-clamp-2 text-lg font-bold text-foreground">
        <Link
          href={`/shop/${item.productId}`}
          className="transition-colors hover:text-primary"
        >
          {item.name}
        </Link>
      </h3>

      {/* Price: struck-through original next to the bold discounted price. */}
      <div className="mt-3 flex items-baseline gap-2">
        {discount !== null ? (
          <span className="text-sm text-muted-foreground line-through">
            {formatPrice(item.price)}
          </span>
        ) : null}
        <span className="text-xl font-extrabold text-foreground">
          {formatPrice(price)}
        </span>
      </div>

      {/* Stock availability. */}
      <div className="mt-2">
        <Badge
          variant="outline"
          className={cn(
            "border-transparent text-[11px] font-semibold",
            outOfStock
              ? "bg-destructive/10 text-destructive"
              : "bg-accent text-accent-foreground",
          )}
        >
          {outOfStock
            ? t("common.outOfStock")
            : t("details.inStockCount", { count: item.stock })}
        </Badge>
      </div>

      {/* Actions: add to the existing cart + remove from the wishlist. */}
      <div className="mt-4 flex items-center gap-2">
        <Button
          onClick={handleAddToCart}
          disabled={outOfStock}
          className="flex-1 gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <ShoppingCart aria-hidden="true" className="size-4" />
          {outOfStock ? t("common.outOfStock") : t("details.addToCart")}
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={handleRemove}
          disabled={removing}
          aria-label={t("wishlist.removeFromAria", { name: item.name })}
          title={t("wishlist.removeTitle")}
          className="size-10 shrink-0 rounded-xl text-muted-foreground hover:border-destructive/40 hover:text-destructive"
        >
          <Trash2
            aria-hidden="true"
            className={cn("size-4", removing && "animate-pulse")}
          />
        </Button>
      </div>
    </article>
  );
}
