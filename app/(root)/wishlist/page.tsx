"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertTriangle, Heart, RotateCcw } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { useWishlist } from "@/contexts/wishlist-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import { dashboardRoot } from "@/lib/dashboard-nav";
import { ProductCardSkeleton } from "@/components/shop/product-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyWishlist } from "@/components/wishlist/empty-wishlist";
import { WishlistGrid } from "@/components/wishlist/wishlist-grid";

/** Loading placeholder that mirrors the shop grid so nothing jumps. */
function WishlistSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

/**
 * `/wishlist` — the signed-in customer's saved products.
 *
 * Guests are redirected to login and come back here after signing in;
 * manager/admin accounts are sent to their own dashboard (the wishlist
 * API is customer-only). Data comes from the shared wishlist context,
 * so the header badge and every heart stay in sync with this page.
 */
export default function WishlistPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();
  const { items, count, loading, error, hydrated, refresh } = useWishlist();
  const t = useTranslations("shop");

  // Guests keep their destination (`/login?redirect=/wishlist`), and
  // non-customer roles never see the customer-only wishlist.
  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace(loginUrlFor("/wishlist"));
      return;
    }
    if (user.role !== "normal-user") {
      router.replace(dashboardRoot(user.role));
    }
  }, [isPending, user, router]);

  // While the session resolves or a redirect is underway, show the
  // loading state instead of flashing the wrong content.
  if (isPending || !user || user.role !== "normal-user") {
    return (
      <section className="mx-auto w-full max-w-[1200px] px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {t("wishlist.title")}
          </h1>
        </header>
        <WishlistSkeletonGrid />
      </section>
    );
  }

  const initialLoad = !hydrated || (loading && items.length === 0);

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 py-8">
      {/* Header: title + total saved + continue shopping. */}
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-foreground sm:text-3xl">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <Heart
                aria-hidden="true"
                className="size-5 fill-destructive"
              />
            </span>
            {t("wishlist.title")}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            {initialLoad
              ? t("wishlist.loading")
              : t("wishlist.savedCount", { count })}
          </p>
        </div>
        <Link href="/shop" className={buttonVariants({ variant: "outline" })}>
          {t("common.continueShopping")}
        </Link>
      </header>

      {initialLoad ? (
        <WishlistSkeletonGrid />
      ) : error && items.length === 0 ? (
        // Load failed and there is nothing to show — offer a retry.
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted px-6 py-14 text-center">
          <AlertTriangle
            aria-hidden="true"
            className="size-9 text-muted-foreground"
          />
          <div>
            <p className="font-semibold text-foreground">
              {t("wishlist.loadErrorTitle")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          </div>
          <Button onClick={() => void refresh()} className="mt-2 gap-2">
            <RotateCcw aria-hidden="true" className="size-4" />
            {t("common.tryAgain")}
          </Button>
        </div>
      ) : count === 0 ? (
        <EmptyWishlist />
      ) : (
        <WishlistGrid items={items} />
      )}
    </section>
  );
}
