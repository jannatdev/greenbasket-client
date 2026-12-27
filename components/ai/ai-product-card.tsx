"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Package, ShoppingCart } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { useCart } from "@/contexts/cart-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { loginUrlFor } from "@/lib/auth-redirect";
import { useCategoryLabel, useUnitLabel } from "@/lib/i18n/product-labels";
import {
  discountPercent,
  effectivePrice,
  formatPrice,
  isOutOfStock,
} from "@/lib/product-format";
import type { Product } from "@/lib/types";
import { cn } from "cn";

interface AiProductCardProps {
  product: Product;
}

/**
 * Compact product card rendered under an AI answer. Every value comes
 * from the MongoDB catalogue the server verified (ids, prices and stock
 * are never model-generated). "View Product" follows the shop's
 * `/shop/[id]` navigation and "Add to Cart" goes through the shared
 * cart context — no separate cart path for AI recommendations.
 */
export function AiProductCard({ product }: AiProductCardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { addItem } = useCart();
  const t = useTranslations("ai");
  const categoryLabel = useCategoryLabel();
  const unitLabel = useUnitLabel();

  const discount = discountPercent(product);
  const outOfStock = isOutOfStock(product);
  const price = effectivePrice(product);

  const handleAddToCart = () => {
    // Never sell something that is toggled off or out of stock.
    if (outOfStock) return;

    // Existing authentication flow: signed-out visitors go to
    // `/login?redirect=…` and come back after signing in.
    if (!user) {
      toast.add({
        type: "info",
        title: t("signIn.required"),
        description: t("signIn.toCart"),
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
        title: t("product.addedToCart"),
        description: t("product.addedToCartDescription", { name: product.name }),
      });
    } catch {
      toast.add({
        type: "error",
        title: t("product.addToCartFailed"),
        description: t("product.addToCartFailedDescription"),
      });
    }
  };

  return (
    <article className="w-full rounded-xl border border-border bg-card p-3 shadow-sm">
      <div className="flex gap-3">
        {/* Thumbnail — same fallback as the shop's product cards. */}
        <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted/60">
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              width={64}
              height={64}
              unoptimized
              className="size-full object-contain p-1"
            />
          ) : (
            <div className="flex size-full items-center justify-center">
              <Package
                aria-hidden="true"
                className="size-7 text-muted-foreground"
              />
            </div>
          )}
        </div>

        {/* Name, category/unit, price, availability. */}
        <div className="min-w-0 flex-1">
          <h4 className="line-clamp-1 text-sm font-bold text-foreground">
            {product.name}
          </h4>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {categoryLabel(product.category)} · {unitLabel(product.unit)}
          </p>

          <div className="mt-1 flex items-baseline gap-1.5">
            {discount !== null ? (
              <span className="text-xs text-muted-foreground line-through">
                {formatPrice(product.price)}
              </span>
            ) : null}
            <span className="text-base font-extrabold text-foreground">
              {formatPrice(price)}
            </span>
          </div>

          <Badge
            variant="outline"
            className={cn(
              "mt-1 border-transparent text-[10px] font-semibold",
              outOfStock
                ? "bg-destructive/10 text-destructive"
                : "bg-accent text-accent-foreground",
            )}
          >
            {outOfStock ? t("product.outOfStock") : t("product.inStock")}
          </Badge>
        </div>
      </div>

      {/* Actions — existing shop navigation + existing cart context. */}
      <div className="mt-3 flex gap-2">
        <Button
          render={<Link href={`/shop/${product._id}`} />}
          variant="outline"
          size="sm"
          className="flex-1 rounded-lg"
        >
          {t("product.viewProduct")}
        </Button>
        <Button
          onClick={handleAddToCart}
          disabled={outOfStock}
          size="sm"
          className="flex-1 gap-1.5 rounded-lg"
        >
          <ShoppingCart aria-hidden="true" className="size-3.5" />
          {outOfStock ? t("product.unavailable") : t("product.addToCart")}
        </Button>
      </div>
    </article>
  );
}
