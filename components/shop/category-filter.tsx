"use client";

import { useTranslations } from "next-intl";

import { cn } from "cn";

/** One selectable category pill. */
export interface CategoryOption {
  /** `"all"` selects every product. */
  slug: string;
  label: string;
}

interface CategoryFilterProps {
  options: CategoryOption[];
  active: string;
  onChange: (slug: string) => void;
}

/**
 * Horizontally scrollable row of category pills, styled like the homepage
 * category chips. The active pill is filled with the brand primary.
 */
export function CategoryFilter({ options, active, onChange }: CategoryFilterProps) {
  const t = useTranslations("shop");

  return (
    <div
      role="group"
      aria-label={t("filter.byCategory")}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {options.map((option) => {
        const isActive = option.slug === active;

        return (
          <button
            key={option.slug}
            type="button"
            onClick={() => onChange(option.slug)}
            aria-pressed={isActive}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              isActive
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary hover:text-primary",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
