"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Package, ShoppingCart, Store } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { useCart } from "@/contexts/cart-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import { useCategoryLabel, useUnitLabel } from "@/lib/i18n/product-labels";
import {
  discountPercent,
  effectivePrice,
  formatPrice,
  isOutOfStock,
} from "@/lib/product-format";
import type { Product } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { cn } from "cn";

interface FeaturedProductCardProps {
  product: Product;
}

/**
 * Product card for the homepage "Featured Products" carousel, following
 * the reference layout: image + discount badge → unit → name → store →
 * category → prices → availability → Add to Cart.
 *
 * The page itself is public, but adding to cart requires a session:
 * signed-out visitors get a sign-in prompt and are sent to /login with a
 * redirect back to this page. Signed-in customers only update the shared
 * cart context (so the navbar badge reflects the new item immediately
 * and the cart syncs to the server) — the card never navigates to
 * checkout; customers reach it on their own through the navbar cart →
 * /cart → checkout flow.
 */
export function FeaturedProductCard({ product }: FeaturedProductCardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isPending } = useAuth();
  const { addItem } = useCart();
  const t = useTranslations("home");
  const categoryLabel = useCategoryLabel();
  const unitLabel = useUnitLabel();

  const discount = discountPercent(product);
  const outOfStock = isOutOfStock(product);
  const price = effectivePrice(product);

  const handleAddToCart = () => {
    // Never sell something that is toggled off or out of stock.
    if (outOfStock || isPending) return;

    // The homepage is public, but only signed-in customers may fill a
    // cart: send visitors to login and bring them straight back here.
    if (!user) {
      toast.add({
        type: "info",
        title: t("productCard.signInRequired.title"),
        description: t("productCard.signInRequired.description", {
          name: product.name,
        }),
      });
      router.push(loginUrlFor(pathname));
      return;
    }

    try {
      addItem({
        productId: product._id,
        name: product.name,
        price,
        // Keep the regular price so checkout can show the discount the
        // server will calculate for the order.
        regularPrice: product.price,
        quantity: 1,
        image: product.image,
        unit: product.unit,
        stock: product.stock,
        isAvailable: product.isAvailable,
        storeId: product.storeId ?? product.store?._id,
        storeName: product.store?.storeName,
      });

      // The cart context increments the quantity when the product is
      // already in the cart, so no duplicate lines are created.

      toast.add({
        type: "success",
        title: t("productCard.addedToCart.title"),
        description: t("productCard.addedToCart.description", {
          name: product.name,
        }),
      });

      // Stay on the page: the item is already visible in the navbar cart
      // badge, and checkout is reached from the cart page whenever the
      // customer is ready.
    } catch {
      toast.add({
        type: "error",
        title: t("productCard.addToCartError.title"),
        description: t("productCard.addToCartError.description"),
      });
    }
  };

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg">
      {/* Image with the discount badge in the top-left corner and the
          wishlist heart in the top-right. */}
      <div className="relative">
        {discount !== null ? (
          <span className="absolute top-0 left-0 z-10 rounded-tl-2xl rounded-br-xl bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-white">
            {t("productCard.discountBadge", { discount })}
          </span>
        ) : null}
        <WishlistButton product={product} className="absolute top-2 right-2 z-10" />
        <div className="flex h-40 items-center justify-center rounded-xl bg-muted/60 p-3">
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
            <div className="flex size-24 items-center justify-center rounded-full bg-card">
              <Package
                aria-hidden="true"
                className="size-10 text-muted-foreground"
              />
            </div>
          )}
        </div>
      </div>

      {/* Sale unit, e.g. "1 kg" / "500 g". */}
      <p className="mt-3 text-xs font-medium text-muted-foreground">
        {unitLabel(product.unit)}
      </p>

      {/* Name — fixed height keeps every card's rows aligned. */}
      <h3 className="mt-1 line-clamp-2 min-h-[2.75rem] text-base font-bold leading-snug text-foreground">
        {product.name}
      </h3>

      {/* Store (optional — products may not be linked to one yet). */}
      <div className="mt-1.5 flex min-h-[1.25rem] items-center gap-1.5 text-xs text-muted-foreground">
        {product.store ? (
          <>
            <Store
              aria-hidden="true"
              className="size-3.5 shrink-0 text-primary"
            />
            <span className="line-clamp-1">{product.store.storeName}</span>
          </>
        ) : null}
      </div>

      {/* Category */}
      <p className="mt-1 text-xs text-muted-foreground">
        {categoryLabel(product.category)}
      </p>

      {/* Prices: struck-through regular next to the prominent deal price. */}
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

      {/* Availability status */}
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
          {outOfStock ? t("common.outOfStock") : t("common.inStock")}
        </Badge>
      </div>

      {/* Add to Cart — green primary button, disabled when unavailable. */}
      <Button
        onClick={handleAddToCart}
        disabled={outOfStock || isPending}
        className="mt-4 w-full gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
      >
        <ShoppingCart aria-hidden="true" className="size-4" />
        {outOfStock ? t("common.outOfStock") : t("productCard.addToCart")}
      </Button>
    </article>
  );
}
