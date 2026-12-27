"use client";

import type { MouseEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Loader2 } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { useWishlist } from "@/contexts/wishlist-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import type { Product } from "@/lib/types";
import { toast } from "@/components/ui/toast";
import { cn } from "cn";

interface WishlistButtonProps {
  /** Only the id and name are used — any `Product` fits. */
  product: Pick<Product, "_id" | "name">;
  /** Extra classes for placement (e.g. absolute positioning on a card). */
  className?: string;
  /** Visual size — cards use the compact button, details the larger one. */
  size?: "sm" | "md";
}

/**
 * Heart toggle used on every product surface (home cards, shop grid,
 * product details, wishlist cards).
 *
 * - outline heart = not saved, filled heart = saved;
 * - saving/removing updates the shared wishlist context, so the header
 *   badge and every other heart re-render at the same moment;
 * - the click never bubbles into the surrounding product link, and
 *   signed-out visitors are sent to login with a `redirect` back to the
 *   page they were on;
 * - repeated clicks while a request is in flight are ignored.
 */
export function WishlistButton({
  product,
  className,
  size = "sm",
}: WishlistButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isPending: authPending } = useAuth();
  const { hydrated, has, isSaving, addItem, removeItem } = useWishlist();
  const reduceMotion = useReducedMotion() ?? false;
  const t = useTranslations("shop");

  const saved = has(product._id);
  const saving = isSaving(product._id);
  // Hold off until the session and the first wishlist load settle, so a
  // click can never save/remove the wrong way around.
  const disabled = authPending || !hydrated || saving;

  const handleToggle = async (event: MouseEvent<HTMLButtonElement>) => {
    // Never follow the surrounding product link or card navigation.
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;

    if (!user) {
      toast.add({
        type: "info",
        title: t("wishlist.signInRequiredTitle"),
        description: t("wishlist.signInRequiredDescription"),
      });
      // Preserve the destination (including any filters/search query)
      // so login returns the visitor to this exact page.
      const search =
        typeof window !== "undefined" ? window.location.search : "";
      router.push(loginUrlFor(`${pathname}${search}`));
      return;
    }

    const failure = saved
      ? await removeItem(product._id)
      : await addItem(product._id);

    if (failure !== null) {
      toast.add({
        type: "error",
        title: saved
          ? t("wishlist.removeErrorTitle")
          : t("wishlist.saveErrorTitle"),
        description: failure,
      });
      return;
    }

    toast.add({
      type: "success",
      title: saved ? t("wishlist.removedTitle") : t("wishlist.savedTitle"),
      description: saved
        ? t("wishlist.removedDescription", { name: product.name })
        : t("wishlist.savedDescription", { name: product.name }),
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={disabled}
      aria-pressed={saved}
      aria-label={
        saved
          ? t("wishlist.removeFromAria", { name: product.name })
          : t("wishlist.saveToAria", { name: product.name })
      }
      title={saved ? t("wishlist.removeTitle") : t("wishlist.saveTitle")}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border border-border bg-card/95 text-muted-foreground shadow-sm transition-all duration-200 hover:border-destructive/40 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60",
        size === "sm" ? "size-8" : "size-11",
        saved && "border-destructive/30 text-destructive hover:bg-destructive/10",
        className,
      )}
    >
      {saving ? (
        <Loader2
          aria-hidden="true"
          className={cn("animate-spin", size === "sm" ? "size-4" : "size-5")}
        />
      ) : (
        <motion.span
          // Remount on state change so the save pops in with a spring.
          key={saved ? "saved" : "idle"}
          initial={reduceMotion ? false : { scale: 0.55 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 20 }}
          className="flex items-center justify-center"
        >
          <Heart
            aria-hidden="true"
            className={cn(
              "transition-colors",
              size === "sm" ? "size-4" : "size-5",
              saved && "fill-destructive",
            )}
          />
        </motion.span>
      )}
    </button>
  );
}
