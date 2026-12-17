import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Check, ShoppingBasket } from "lucide-react";

import promoImage from "@/asset/slide-2.png";

const HIGHLIGHTS = [
  "Farm-fresh fruits and vegetables",
  "Everyday household essentials",
  "Fast delivery from local stores",
];

/**
 * Shared two-column shell for the Login and Register pages.
 * Desktop: grocery promo image on the left, form on the right.
 * Mobile: single-column form layout.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden lg:block">
        <Image
          src={promoImage}
          alt="Paper bag filled with fresh fruits and vegetables"
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10"
        />
        <div className="relative z-10 flex h-full flex-col justify-between p-10 text-white">
          <Link
            href="/"
            className="flex w-fit items-center gap-2.5"
            aria-label="GreenBasket home"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground ring-1 ring-white/20">
              <ShoppingBasket aria-hidden="true" className="size-5" />
            </span>
            <span className="text-xl font-extrabold tracking-tight">
              Green<span className="text-[#8DBF67]">Basket</span>
            </span>
          </Link>

          <div className="max-w-md">
            <h2 className="text-3xl leading-tight font-bold">
              Fresh groceries, delivered to your doorstep.
            </h2>
            <ul className="mt-6 grid gap-3">
              {HIGHLIGHTS.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 text-sm text-white/90"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30"
                  >
                    <Check className="size-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-white/60">
            © GreenBasket. Freshness you can trust.
          </p>
        </div>
      </aside>

      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-6 flex items-center justify-center gap-2.5 lg:hidden"
            aria-label="GreenBasket home"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShoppingBasket aria-hidden="true" className="size-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-foreground">
              Green<span className="text-primary">Basket</span>
            </span>
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
