"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";

import { categories } from "@/lib/data/categories";
import { useCategoryLabel } from "@/lib/i18n/product-labels";

/**
 * Hero left column: grocery category list with a View All Categories option.
 * On small screens it becomes a horizontally scrollable chip strip above
 * the banner so the layout stays responsive.
 */
export function CategorySidebar() {
  const t = useTranslations("home");
  const categoryLabel = useCategoryLabel();

  return (
    <>
       {/* Mobile / tablet: horizontal category strip  */}
      <div
        aria-label={t("categorySidebar.ariaLabel")}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden"
      >
        {categories.map(category => {
          const Icon = category.icon;
          return (
            <Link
              key={category.slug}
              href={`/shop?category=${category.slug}`}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors hover:border-primary hover:text-primary"
            >
              <Icon aria-hidden="true" className="size-4 text-primary" />
              {categoryLabel(category.slug)}
            </Link>
          );})
        }
        <Link
          href="/shop"
          className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-border px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors hover:border-primary hover:text-primary"
        >
          {t("common.viewAll")}
          <ChevronRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
      

      {/* Desktop: sidebar card */}
      <aside
        aria-label={t("categorySidebar.ariaLabel")}
        className="hidden w-full shrink-0 rounded-2xl border border-border bg-card p-4 lg:block lg:w-[264px]"
      >
        <ul className="divide-y divide-border">
          {categories.map((category) => {
            const Icon = category.icon;
            return (
              <li key={category.slug}>
                <Link
                  href={`/shop?category=${category.slug}`}
                  className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm font-medium transition-colors hover:bg-primary/5 hover:text-primary"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon aria-hidden="true" className="size-4.5" />
                  </span>
                  {categoryLabel(category.slug)}
                </Link>
              </li>
            );
          })}
        </ul>

        <Link
          href="/shop"
          className="mt-4 flex w-full items-center justify-center gap-1 rounded-full border border-border py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
        >
          {t("categorySidebar.viewAllCategories")}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </aside>
    </>
  );
}
