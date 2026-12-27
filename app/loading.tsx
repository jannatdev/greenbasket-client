"use client";

import { useTranslations } from "next-intl";
import { ShoppingBasket } from "lucide-react";

import { Spinner } from "@/components/ui/spinner";

/**
 * Root loading screen: instant branded feedback while the very first route
 * (navbar + page data) streams in, and a fallback for any route without a
 * more specific `loading.tsx` of its own. Prerendered, so the markup must
 * stay deterministic (no randomness or timestamps).
 */
export default function RootLoading() {
  const t = useTranslations("errors");

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
        <ShoppingBasket aria-hidden="true" className="size-8" />
      </span>
      <div className="flex flex-col items-center gap-3">
        <p className="text-2xl font-extrabold tracking-tight">
          Green<span className="text-primary">Basket</span>
        </p>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner className="text-primary" />
          {t("loading")}
        </p>
      </div>
    </div>
  );
}
