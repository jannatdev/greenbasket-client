"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "framer-motion";
import { Package, Star } from "lucide-react";

import { useUnitLabel } from "@/lib/i18n/product-labels";
import {
  BRAND_AMBER,
  discountPercent,
  effectivePrice,
  formatPrice,
} from "@/lib/product-format";
import type { Product } from "@/lib/types";
import { WishlistButton } from "@/components/wishlist/wishlist-button";

/** A product counts as "New" when it was listed within this window. */
const NEW_WINDOW_DAYS = 14;

/** Whether a product is recent enough to wear the New badge. */
const isNewArrival = (product: Product): boolean => {
  const created = Date.parse(product.createdAt);
  if (!Number.isFinite(created)) return false;
  return Date.now() - created <= NEW_WINDOW_DAYS * 24 * 60 * 60 * 1000;
};

interface SpecialOfferCardProps {
  product: Product;
}

/**
 * Discounted product card for the homepage "Special Offers" grid,
 * following the reference layout: New / discount badges → image →
 * struck-through original + highlighted deal price → name → rating.
 */
export function SpecialOfferCard({ product }: SpecialOfferCardProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const t = useTranslations("home");
  const unitLabel = useUnitLabel();
  const discount = discountPercent(product);
  const price = effectivePrice(product);
  const isNew = isNewArrival(product);

  return (
    <motion.article
      initial={false}
      whileHover={reduceMotion ? undefined : { y: -6 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="group flex h-full flex-col rounded-2xl border border-border bg-card p-3 transition-shadow duration-300 hover:shadow-lg"
    >
      {/* Badge row: New on the left, discount circle on the right. */}
      <div className="flex items-start justify-between gap-2">
        {isNew ? (
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-bold text-foreground"
            style={{ backgroundColor: BRAND_AMBER }}
          >
            {t("productCard.newBadge")}
          </span>
        ) : (
          <span aria-hidden="true" />
        )}
        {discount !== null ? (
          <span className="rounded-full bg-destructive px-2.5 py-1 text-[11px] font-bold text-white">
            -{discount}%
          </span>
        ) : null}
      </div>

      {/* Product image — links to the product details page. The wishlist
          heart sits beside the link (never inside it), so clicking it can
          never trigger navigation. */}
      <div className="relative mt-3">
        <Link
          href={`/shop/${product._id}`}
          aria-label={t("productCard.viewProduct", { name: product.name })}
          className="flex h-32 items-center justify-center rounded-xl bg-muted/60 p-3 sm:h-36"
        >
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              loading="lazy"
              width={320}
              height={240}
              unoptimized
              className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <span className="flex size-20 items-center justify-center rounded-full bg-card">
              <Package
                aria-hidden="true"
                className="size-8 text-muted-foreground"
              />
            </span>
          )}
        </Link>
        <WishlistButton product={product} className="absolute top-2 right-2" />
      </div>

      {/* Prices: struck-through original next to the prominent deal price. */}
      <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="text-xs text-muted-foreground line-through sm:text-sm">
          {formatPrice(product.price)}
        </span>
        <span className="text-lg font-extrabold text-destructive sm:text-xl">
          {formatPrice(price)}
        </span>
      </div>

      {/* Name — fixed height keeps every card's rows aligned. */}
      <h3 className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-foreground">
        <Link
          href={`/shop/${product._id}`}
          className="transition-colors hover:text-primary"
        >
          {product.name}
        </Link>
      </h3>

      {/* Sale unit, e.g. "1 kg" / "500 g". */}
      <p className="mt-0.5 text-xs text-muted-foreground">
        {unitLabel(product.unit)}
      </p>

      {/* Rating — five stars in the deep yellow of the site's buttons. */}
      <div
        className="mt-2 flex items-center gap-0.5"
        aria-label={t("productCard.ratingLabel")}
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            aria-hidden="true"
            className="size-3.5"
            style={{ color: BRAND_AMBER, fill: BRAND_AMBER }}
          />
        ))}
      </div>
    </motion.article>
  );
}
