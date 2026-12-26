import { categories } from "@/lib/data/categories";
import type { Product } from "@/lib/types";

/** Currency used across the storefront (see the reference product card). */
export const CURRENCY = "$";

/**
 * Deep yellow of the site's primary buttons (`components/ui/button.tsx`
 * `default` variant) — used for the card's discount badge and stars so
 * they match every other button.
 */
export const BRAND_AMBER = "#f9a825";

/** Display names for the category slugs stored on each product. */
const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  categories.map((category) => [category.slug, category.name]),
);

/** Sale-unit labels, e.g. "kg" → "1 kg" (see the product form's Unit select). */
const UNIT_LABELS: Record<string, string> = {
  kg: "1 kg",
  g: "500 g",
  litre: "1 litre",
  ml: "500 ml",
  piece: "1 piece",
  dozen: "1 dozen",
  pack: "1 pack",
};

/** Human readable category name, falling back to the raw slug. */
export function categoryLabel(slug: string): string {
  return CATEGORY_LABELS[slug] ?? slug;
}

/** Human readable sale unit, e.g. "kg" → "1 kg". */
export function unitLabel(unit: string): string {
  return UNIT_LABELS[unit] ?? unit;
}

/** Price the customer pays: the discount price when there is one. */
export function effectivePrice(
  product: Pick<Product, "price" | "discountPrice">,
): number {
  return product.discountPrice ?? product.price;
}

/**
 * Whole-number discount, e.g. 10 for a $20 → $18 product.
 * Returns null when the product has no valid discount.
 */
export function discountPercent(
  product: Pick<Product, "price" | "discountPrice">,
): number | null {
  const { discountPrice, price } = product;
  if (discountPrice === undefined || discountPrice >= price || price <= 0) {
    return null;
  }
  return Math.round((1 - discountPrice / price) * 100);
}

/** A product is purchasable only when it is enabled and has stock. */
export function isOutOfStock(
  product: Pick<Product, "isAvailable" | "stock">,
): boolean {
  return !product.isAvailable || product.stock <= 0;
}

/** Formats a price as `$20` / `$18.50` (whole numbers keep no decimals). */
export function formatPrice(value: number): string {
  const amount = Number.isInteger(value) ? String(value) : value.toFixed(2);
  return `${CURRENCY}${amount}`;
}
