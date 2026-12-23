import Link from "next/link";
import { Home, ShoppingBasket, Store } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

/**
 * Custom 404 page. Handles both `notFound()` calls and unmatched URLs.
 * It renders inside the root layout only (no navbar/footer), so it carries
 * its own navigation back into the app.
 */
export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[75vh] w-full max-w-[1200px] flex-col items-center justify-center gap-6 px-4 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
        <ShoppingBasket aria-hidden="true" className="size-8" />
      </span>
      <div className="flex flex-col items-center gap-2">
        <p className="text-6xl font-extrabold tracking-tight text-primary">
          404
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
          Page not found
        </h1>
        <p className="max-w-md text-sm text-muted-foreground md:text-base">
          The page you are looking for does not exist, has been moved, or the
          link is outdated. Fresh groceries are just a click away.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          <Home aria-hidden="true" />
          Go home
        </Link>
        <Link
          href="/shop"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          <Store aria-hidden="true" />
          Browse shop
        </Link>
      </div>
    </section>
  );
}
