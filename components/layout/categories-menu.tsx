"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronRight, LayoutGrid } from "lucide-react";

import { categories } from "@/lib/data/categories";
import { useCategoryLabel } from "@/lib/i18n/product-labels";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Left-side navbar button with a down arrow that opens the grocery
 * category menu (each item links to the shop with that category).
 */
export function CategoriesMenu() {
  const t = useTranslations("nav");
  const categoryLabel = useCategoryLabel();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:bg-white/10">
        <LayoutGrid aria-hidden="true" className="size-4" />
        {t("categoriesMenu.label")}
        <ChevronDown
          aria-hidden="true"
          className="size-3.5 transition-transform group-data-popup-open:rotate-180"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={8}
        className="min-w-60 p-2"
      >
        {categories.map((category) => {
          const Icon = category.icon;
          return (
            <DropdownMenuItem
              key={category.slug}
              render={<Link href={`/shop?category=${category.slug}`} />}
              className="gap-3 px-2 py-2 text-sm font-medium"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon aria-hidden="true" className="size-4" />
              </span>
              {categoryLabel(category.slug)}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator className="my-1.5" />

        <DropdownMenuItem
          render={<Link href="/shop" />}
          className="gap-2 px-2 py-2 text-sm font-semibold text-primary"
        >
          {t("categoriesMenu.viewAll")}
          <ChevronRight aria-hidden="true" className="size-4" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
