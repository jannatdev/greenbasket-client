"use client";

import Link from "next/link";
import { Heart } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

/**
 * Friendly empty state for a wishlist with no saved products, with a
 * Shop Now call-to-action back to the catalogue.
 */
export function EmptyWishlist() {
  return (
    <Empty className="rounded-2xl border border-dashed bg-muted/40 px-6 py-14">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Heart aria-hidden="true" className="fill-destructive text-destructive" />
        </EmptyMedia>
        <EmptyTitle className="text-lg">Your Wishlist is Empty!</EmptyTitle>
        <EmptyDescription>
          Tap the heart on any product to save your favorite groceries here —
          your saved picks will always be one click away.
        </EmptyDescription>
      </EmptyHeader>
      <Link
        href="/shop"
        className={`${buttonVariants({ className: "mt-4 gap-2" })} bg-primary text-primary-foreground hover:bg-primary/90`}
      >
        Shop Now
      </Link>
    </Empty>
  );
}
