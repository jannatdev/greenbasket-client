"use client";

import { useMessages } from "next-intl";

import {
  categoryLabel as fallbackCategoryLabel,
  unitLabel as fallbackUnitLabel,
} from "@/lib/product-format";

type LabelDict = Record<string, string>;

/**
 * Product category / sale-unit display names in the active language.
 *
 * The labels live in `messages/<locale>/shop.json` (`categories`, `units`)
 * so they translate with the rest of the UI; unknown slugs (e.g. a category
 * added to the database later) fall back to the English data label from
 * `lib/product-format.ts`.
 */
export function useCategoryLabel(): (slug: string) => string {
  const messages = useMessages();
  const categories = messages.shop.categories as LabelDict;
  return (slug: string) => categories[slug] ?? fallbackCategoryLabel(slug);
}

export function useUnitLabel(): (unit: string) => string {
  const messages = useMessages();
  const units = messages.shop.units as LabelDict;
  return (unit: string) => units[unit] ?? fallbackUnitLabel(unit);
}
