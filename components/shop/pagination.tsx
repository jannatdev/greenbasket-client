"use client";

import { type FormEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

interface PaginationProps {
  /** Current page, 1-based. */
  page: number;
  /** Total number of pages (always ≥ 1). */
  pageCount: number;
  onChange: (page: number) => void;
}

/** Page numbers with `…` gaps, e.g. `[1, "…", 4, 5, 6, "…", 12]`. */
function pageNumbers(page: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const wanted = new Set<number>([1, pageCount, page - 1, page, page + 1]);
  const sorted = [...wanted]
    .filter((value) => value >= 1 && value <= pageCount)
    .sort((a, b) => a - b);

  const result: (number | "gap")[] = [];
  let previous = 0;
  for (const value of sorted) {
    if (previous && value - previous > 1) result.push("gap");
    result.push(value);
    previous = value;
  }
  return result;
}

/**
 * Pagination bar: page buttons, prev/next arrows and a "Go to page"
 * field that jumps straight to any page (skip-page option).
 */
export function Pagination({ page, pageCount, onChange }: PaginationProps) {
  const t = useTranslations("shop");

  const goTo = (next: number) => {
    const target = Math.min(Math.max(next, 1), pageCount);
    if (target !== page) onChange(target);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = form.elements.namedItem("page");
    const target = Number.parseInt(
      field instanceof HTMLInputElement ? field.value : "",
      10,
    );

    if (Number.isNaN(target)) {
      form.reset();
      return;
    }

    const clamped = Math.min(Math.max(target, 1), pageCount);
    if (clamped === page) form.reset();
    else onChange(clamped);
  };

  const numbers = pageNumbers(page, pageCount);

  return (
    <nav
      aria-label={t("pagination.nav")}
      className="flex flex-col items-center gap-4 pt-2 sm:flex-row sm:justify-between"
    >
      {/* Page buttons */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => goTo(page - 1)}
          disabled={page === 1}
          aria-label={t("pagination.previous")}
          className="flex size-9 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>

        {numbers.map((value, index) =>
          value === "gap" ? (
            <span
              key={`gap-${index}`}
              aria-hidden="true"
              className="px-1 text-sm text-muted-foreground"
            >
              …
            </span>
          ) : (
            <button
              key={value}
              type="button"
              onClick={() => goTo(value)}
              aria-current={value === page ? "page" : undefined}
              aria-label={t("pagination.page", { page: value })}
              className={cn(
                "flex size-9 items-center justify-center rounded-xl border px-2 text-sm font-medium transition-colors",
                value === page
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-primary hover:text-primary",
              )}
            >
              {value}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => goTo(page + 1)}
          disabled={page === pageCount}
          aria-label={t("pagination.next")}
          className="flex size-9 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>

      {/* Skip-to-page field */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <span className="text-sm text-muted-foreground">
          {t("pagination.pageOf", { page, pageCount })}
        </span>
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label
            htmlFor="shop-skip-page"
            className="text-sm text-muted-foreground"
          >
            {t("pagination.goToPage")}
          </label>
          <input
            id="shop-skip-page"
            name="page"
            key={page}
            type="number"
            inputMode="numeric"
            min={1}
            max={pageCount}
            defaultValue={page}
            className="h-9 w-16 rounded-xl border border-border bg-card px-2 text-center text-sm text-foreground outline-none transition-colors focus:border-primary"
          />
          <button
            type="submit"
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-9 rounded-xl px-3 font-semibold",
            )}
          >
            {t("pagination.go")}
          </button>
        </form>
      </div>
    </nav>
  );
}
