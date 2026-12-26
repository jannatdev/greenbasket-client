import { WishlistCard } from "@/components/wishlist/wishlist-card";
import type { WishlistItemView } from "@/lib/api/wishlist";

interface WishlistGridProps {
  items: WishlistItemView[];
}

/**
 * Responsive wishlist grid — the same 1/2/3-column layout as the shop
 * grid, so saved products look identical to the catalogue cards.
 */
export function WishlistGrid({ items }: WishlistGridProps) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
      {items.map((item) => (
        <WishlistCard key={item.productId} item={item} />
      ))}
    </div>
  );
}
