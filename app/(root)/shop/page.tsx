import { Suspense } from "react";

import { ProductCardSkeleton } from "@/components/shop/product-card";
import { ShopBrowser } from "@/components/shop/shop-browser";

/** Static shell shown while the search params stream in. */
function ShopFallback() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

/** Awaits `?category=…`, `?store=…` and `?q=…`, then hands them to the shop. */
async function ShopLoader({
  searchParams,
}: {
  searchParams: PageProps<"/shop">["searchParams"];
}) {
  const query = await searchParams;
  const rawCategory = query?.category;
  const category = typeof rawCategory === "string" && rawCategory ? rawCategory : undefined;
  const rawStore = query?.store;
  const store = typeof rawStore === "string" && rawStore ? rawStore : undefined;
  const rawSearch = query?.q;
  const search = typeof rawSearch === "string" && rawSearch.trim() ? rawSearch.trim() : undefined;

  return (
    <ShopBrowser
      key={`${category ?? "all"}:${store ?? ""}:${search ?? ""}`}
      initialCategory={category}
      initialStore={store}
      initialSearch={search}
    />
  );
}

/** `/shop` — browsable product grid with category filters and pagination. */
export default function ShopPage(props: PageProps<"/shop">) {
  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 py-8">
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          Shop
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Fresh groceries from local stores — filter by category and browse at
          your own pace.
        </p>
      </header>

      <Suspense fallback={<ShopFallback />}>
        <ShopLoader searchParams={props.searchParams} />
      </Suspense>
    </section>
  );
}
