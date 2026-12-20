"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Loader2,
  Minus,
  Package,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShoppingCart,
  Store,
  Trash2,
} from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { useCart } from "@/contexts/cart-context";
import { loginUrlFor } from "@/lib/auth-redirect";
import { computeCheckoutTotals, FREE_DELIVERY_THRESHOLD } from "@/lib/checkout-pricing";
import { dashboardRoot } from "@/lib/dashboard-nav";
import { formatPrice, unitLabel } from "@/lib/product-format";
import type { CartItem } from "@/lib/types";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";

function itemIssue(item: CartItem): string | null {
  if (item.isAvailable === false) return "Unavailable";
  if (typeof item.stock === "number") {
    if (item.stock <= 0) return "Out of stock";
    if (item.quantity > item.stock) return `Only ${item.stock} in stock`;
  }
  return null;
}

export default function CustomerCartPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();
  const {
    items,
    count,
    syncState,
    syncError,
    hydrated,
    refresh,
    changeQuantity,
    removeItemAsync,
  } = useCart();

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<CartItem | null>(null);
  const [removing, setRemoving] = useState(false);

  // Redirect unauthenticated visitors to login and return here afterwards.
  useEffect(() => {
    if (isPending || user) return;
    router.replace(loginUrlFor("/dashboard/customer/cart"));
  }, [isPending, user, router]);

  // Refresh cart from MongoDB when the customer opens this page so prices,
  // store names, availability and stock limits are always current.
  useEffect(() => {
    if (isPending || !user || user.role !== "normal-user") return;
    void refresh();
  }, [isPending, user, refresh]);

  const totals = useMemo(
    () =>
      computeCheckoutTotals(
        items.map((item) => ({
          price: item.regularPrice ?? item.price,
          discountPrice:
            item.regularPrice !== undefined && item.regularPrice !== item.price
              ? item.price
              : undefined,
          quantity: item.quantity,
        })),
      ),
    [items],
  );

  const hasBlockingIssue = useMemo(
    () => items.some((item) => itemIssue(item) !== null),
    [items],
  );

  const payableBeforeDelivery = totals.subtotal - totals.discount;
  const freeDeliveryRemaining = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - payableBeforeDelivery,
  );

  const handleQuantityChange = async (item: CartItem, nextQuantity: number) => {
    if (updatingId || removing) return;
    if (nextQuantity < 1) return;
    if (typeof item.stock === "number" && nextQuantity > item.stock) {
      toast.add({
        type: "error",
        title: "Stock limit reached",
        description: `Only ${item.stock} unit(s) of "${item.name}" are available.`,
      });
      return;
    }

    setUpdatingId(item.productId);
    const error = await changeQuantity(item.productId, nextQuantity);
    setUpdatingId(null);

    if (error) {
      toast.add({
        type: "error",
        title: "Could not update quantity",
        description: error,
      });
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget || removing) return;
    const target = removeTarget;
    setRemoving(true);
    const error = await removeItemAsync(target.productId);
    setRemoving(false);
    setRemoveTarget(null);

    if (error) {
      toast.add({
        type: "error",
        title: "Could not remove item",
        description: error,
      });
      return;
    }

    toast.add({
      type: "success",
      title: "Removed from cart",
      description: `"${target.name}" was removed from your cart.`,
    });
  };

  if (isPending || !user || !hydrated || (syncState === "syncing" && items.length === 0)) {
    return <CartPageSkeleton />;
  }

  if (user.role !== "normal-user") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="My Cart"
          description="Review your items before heading to checkout."
        />
        <EmptyState
          icon={ShieldAlert}
          title="Customers only"
          description="Only customer accounts can manage a shopping cart. Sign in with a customer account to continue."
          action={
            <Button render={<Link href={dashboardRoot(user.role)} />}>
              Go to my dashboard
            </Button>
          }
        />
      </div>
    );
  }

  const isEmpty = items.length === 0;
  const checkoutDisabled = isEmpty || hasBlockingIssue || Boolean(updatingId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Cart"
        description={
          isEmpty
            ? "Review your items before heading to checkout."
            : `${count} item${count === 1 ? "" : "s"} in your cart.`
        }
        actions={
          <Link href="/shop" className={buttonVariants({ variant: "outline" })}>
            Continue shopping
          </Link>
        }
      />

      {syncState === "error" ? (
        <Card className="border-destructive/40 bg-destructive/5 py-3">
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm">
              <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-destructive"
              />
              <div>
                <p className="font-medium text-foreground">
                  Could not sync your cart
                </p>
                <p className="text-xs text-muted-foreground">
                  {syncError ?? "Please try refreshing your cart."}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => void refresh()}
            >
              <RefreshCw aria-hidden="true" className="size-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {isEmpty ? (
        <Card>
          <CardContent className="py-6">
            <EmptyState
              icon={ShoppingCart}
              title="Your cart is empty"
              description="Add fresh groceries from the shop and they will show up here."
              className="border-0 bg-transparent py-10"
              action={
                <Link href="/shop" className={buttonVariants({ size: "lg" })}>
                  Continue Shopping
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Cart items</CardTitle>
                  <CardDescription>
                    Prices and stock are synced with the store in real time.
                  </CardDescription>
                </div>
                {syncState === "syncing" ? (
                  <Badge variant="outline" className="gap-1.5">
                    <Loader2 aria-hidden="true" className="size-3 animate-spin" />
                    Syncing…
                  </Badge>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              {hasBlockingIssue ? (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                  <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>
                    One or more items are unavailable or exceed current stock.
                    Adjust quantities or remove them before checking out.
                  </span>
                </div>
              ) : null}

              {/* Desktop / tablet table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-56">Product</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                      <TableHead className="w-12 text-right">
                        <span className="sr-only">Remove</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => {
                      const isUpdating = updatingId === item.productId;
                      const issue = itemIssue(item);
                      const atMaxStock =
                        typeof item.stock === "number" &&
                        item.quantity >= item.stock;
                      const hasDiscount =
                        item.regularPrice !== undefined &&
                        item.regularPrice > item.price;

                      return (
                        <TableRow key={item.productId}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                                {item.image ? (
                                  <Image
                                    src={item.image}
                                    alt={item.name}
                                    width={56}
                                    height={56}
                                    unoptimized
                                    className="size-full object-contain"
                                  />
                                ) : (
                                  <Package
                                    aria-hidden="true"
                                    className="size-5 text-muted-foreground"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <Link
                                  href={`/shop/${item.productId}`}
                                  className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                                >
                                  {item.name}
                                </Link>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                                  {item.storeName ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Store
                                        aria-hidden="true"
                                        className="size-3 text-primary"
                                      />
                                      {item.storeName}
                                    </span>
                                  ) : null}
                                  {item.unit ? (
                                    <span>{unitLabel(item.unit)}</span>
                                  ) : null}
                                </div>
                                {issue ? (
                                  <Badge
                                    variant="destructive"
                                    className="mt-1 text-[10px]"
                                  >
                                    {issue}
                                  </Badge>
                                ) : typeof item.stock === "number" &&
                                  item.stock <= 5 ? (
                                  <p className="mt-1 inline-flex w-fit items-center rounded-full bg-[#f9a825]/15 px-2 py-0.5 text-[11px] font-medium text-foreground">
                                    Only {item.stock} left
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium tabular-nums">
                                {formatPrice(item.price)}
                              </span>
                              {hasDiscount && item.regularPrice !== undefined ? (
                                <span className="text-xs text-muted-foreground line-through tabular-nums">
                                  {formatPrice(item.regularPrice)}
                                </span>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="flex items-center rounded-lg border border-border bg-card">
                                <button
                                  type="button"
                                  aria-label={`Decrease quantity of ${item.name}`}
                                  disabled={isUpdating || item.quantity <= 1}
                                  onClick={() =>
                                    void handleQuantityChange(
                                      item,
                                      item.quantity - 1,
                                    )
                                  }
                                  className="flex size-8 items-center justify-center rounded-l-lg text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                                >
                                  <Minus aria-hidden="true" className="size-3.5" />
                                </button>
                                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                                  {isUpdating ? (
                                    <Loader2
                                      aria-label="Updating quantity"
                                      className="mx-auto size-3.5 animate-spin text-primary"
                                    />
                                  ) : (
                                    item.quantity
                                  )}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase quantity of ${item.name}`}
                                  disabled={
                                    isUpdating ||
                                    atMaxStock ||
                                    item.isAvailable === false
                                  }
                                  onClick={() =>
                                    void handleQuantityChange(
                                      item,
                                      item.quantity + 1,
                                    )
                                  }
                                  className="flex size-8 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                                >
                                  <Plus aria-hidden="true" className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatPrice(item.price * item.quantity)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Remove ${item.name}`}
                              disabled={isUpdating || removing}
                              onClick={() => setRemoveTarget(item)}
                              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 aria-hidden="true" className="size-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile card list */}
              <ul className="flex flex-col gap-3 md:hidden">
                {items.map((item) => {
                  const isUpdating = updatingId === item.productId;
                  const issue = itemIssue(item);
                  const atMaxStock =
                    typeof item.stock === "number" &&
                    item.quantity >= item.stock;
                  const hasDiscount =
                    item.regularPrice !== undefined &&
                    item.regularPrice > item.price;

                  return (
                    <li
                      key={item.productId}
                      className="flex gap-3 rounded-xl border border-border bg-muted/40 p-3"
                    >
                      <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-card">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            width={64}
                            height={64}
                            unoptimized
                            className="size-full object-contain"
                          />
                        ) : (
                          <Package
                            aria-hidden="true"
                            className="size-6 text-muted-foreground"
                          />
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/shop/${item.productId}`}
                              className="block truncate text-sm font-semibold text-foreground hover:text-primary"
                            >
                              {item.name}
                            </Link>
                            {item.storeName ? (
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                <Store
                                  aria-hidden="true"
                                  className="size-3 text-primary"
                                />
                                {item.storeName}
                              </p>
                            ) : null}
                            <p className="text-xs text-muted-foreground">
                              {formatPrice(item.price)}
                              {hasDiscount && item.regularPrice !== undefined ? (
                                <span className="ml-1.5 line-through">
                                  {formatPrice(item.regularPrice)}
                                </span>
                              ) : null}
                              {item.unit ? ` · ${unitLabel(item.unit)}` : ""}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Remove ${item.name}`}
                            disabled={isUpdating || removing}
                            onClick={() => setRemoveTarget(item)}
                            className="shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </Button>
                        </div>

                        {issue ? (
                          <Badge variant="destructive" className="w-fit text-[10px]">
                            {issue}
                          </Badge>
                        ) : null}

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center rounded-lg border border-border bg-card">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              disabled={isUpdating || item.quantity <= 1}
                              onClick={() =>
                                void handleQuantityChange(
                                  item,
                                  item.quantity - 1,
                                )
                              }
                              className="flex size-8 items-center justify-center rounded-l-lg text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                            >
                              <Minus aria-hidden="true" className="size-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm font-semibold tabular-nums">
                              {isUpdating ? (
                                <Loader2
                                  aria-label="Updating quantity"
                                  className="mx-auto size-3.5 animate-spin text-primary"
                                />
                              ) : (
                                item.quantity
                              )}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              disabled={
                                isUpdating ||
                                atMaxStock ||
                                item.isAvailable === false
                              }
                              onClick={() =>
                                void handleQuantityChange(
                                  item,
                                  item.quantity + 1,
                                )
                              }
                              className="flex size-8 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                            >
                              <Plus aria-hidden="true" className="size-3.5" />
                            </button>
                          </div>

                          <p className="text-sm font-bold tabular-nums">
                            {formatPrice(item.price * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Cart summary</CardTitle>
              <CardDescription>
                Final totals are verified by the server at checkout.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Total items</span>
                <span className="font-medium tabular-nums">{count}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium tabular-nums">
                  {formatPrice(totals.subtotal)}
                </span>
              </div>
              {totals.discount > 0 ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Discount</span>
                  <span className="font-medium text-primary tabular-nums">
                    -{formatPrice(totals.discount)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Delivery charge</span>
                <span className="font-medium tabular-nums">
                  {totals.deliveryCharge === 0
                    ? "Free"
                    : formatPrice(totals.deliveryCharge)}
                </span>
              </div>
              {freeDeliveryRemaining > 0 ? (
                <p className="rounded-lg bg-accent/60 px-3 py-2 text-xs text-accent-foreground">
                  Add {formatPrice(freeDeliveryRemaining)} more for free delivery.
                </p>
              ) : (
                <p className="rounded-lg bg-accent/60 px-3 py-2 text-xs text-accent-foreground">
                  You unlocked free delivery on this order.
                </p>
              )}
              <Separator />
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">Total payable</span>
                <span className="text-lg font-bold tabular-nums">
                  {formatPrice(totals.total)}
                </span>
              </div>

              {checkoutDisabled ? (
                <Button disabled className="mt-2 w-full">
                  Proceed to Checkout
                </Button>
              ) : (
                <Link
                  href="/dashboard/customer/checkout"
                  className={buttonVariants({
                    className:
                      "mt-2 w-full bg-primary text-primary-foreground hover:bg-primary/90",
                  })}
                >
                  Proceed to Checkout
                </Link>
              )}
              <Link
                href="/shop"
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full",
                })}
              >
                Continue Shopping
              </Link>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Confirmation dialog before removing a product */}
      <AlertDialog
        open={removeTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !removing) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove item from cart?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget
                ? `Remove "${removeTarget.name}" (${removeTarget.quantity} unit${removeTarget.quantity === 1 ? "" : "s"}) from your cart?`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={removing}
              onClick={() => void handleConfirmRemove()}
            >
              {removing ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : null}
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CartPageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Cart"
        description="Review your items before heading to checkout."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 w-full rounded-2xl bg-muted lg:col-span-2" />
        <Skeleton className="h-72 w-full rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
