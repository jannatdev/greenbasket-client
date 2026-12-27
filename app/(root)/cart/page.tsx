"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Minus, Package, Plus, ShoppingCart, Trash2 } from "lucide-react";

import { useCart } from "@/contexts/cart-context";
import { formatPrice } from "@/lib/product-format";
import { useUnitLabel } from "@/lib/i18n/product-labels";
import { buttonVariants, Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

/** One summary line in the order summary card. */
function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}

/**
 * `/cart` — the customer's cart, driven entirely by the CartContext so the
 * rows, the totals and the navbar badge always agree (single source of
 * truth, no refresh needed).
 */
export default function CartPage() {
  const { items, count, setQuantity, removeItem, clearCart } = useCart();
  const t = useTranslations("shop");
  const unitLabel = useUnitLabel();

  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 py-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {t("cart.title")}
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            {t("cart.itemCount", { count })}
          </p>
        </div>
        <Link href="/shop" className={buttonVariants({ variant: "outline" })}>
          {t("common.continueShopping")}
        </Link>
      </header>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted px-6 py-14 text-center">
          <ShoppingCart
            aria-hidden="true"
            className="size-9 text-muted-foreground"
          />
          <div>
            <p className="font-semibold text-foreground">
              {t("cart.emptyTitle")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("cart.emptyDescription")}
            </p>
          </div>
          <Link
            href="/shop"
            className={`${buttonVariants({ className: "mt-2" })}`}
          >
            {t("common.browseProducts")}
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Items */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle>{t("cart.itemsTitle")}</CardTitle>
                <CardDescription>
                  {t("cart.itemsDescription")}
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearCart}
                className="gap-1.5 text-muted-foreground hover:text-destructive"
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                {t("cart.clear")}
              </Button>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              {items.map((item) => (
                <div
                  key={item.productId}
                  className="flex gap-4 rounded-2xl border border-border bg-muted p-3 sm:p-4"
                >
                  {/* Image */}
                  <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-card sm:size-24">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        width={96}
                        height={96}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Package
                        aria-hidden="true"
                        className="size-8 text-muted-foreground"
                      />
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {item.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatPrice(item.price)}
                          {item.unit
                            ? ` ${t("cart.perUnit", {
                                unit: unitLabel(item.unit),
                              })}`
                            : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={t("cart.removeItem", { name: item.name })}
                        onClick={() => removeItem(item.productId)}
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      {/* Quantity stepper */}
                      <div className="flex items-center rounded-lg border border-border bg-card">
                        <button
                          type="button"
                          aria-label={t("cart.decreaseQuantity", {
                            name: item.name,
                          })}
                          onClick={() =>
                            setQuantity(item.productId, item.quantity - 1)
                          }
                          className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <Minus aria-hidden="true" className="size-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={t("cart.increaseQuantity", {
                            name: item.name,
                          })}
                          onClick={() =>
                            setQuantity(item.productId, item.quantity + 1)
                          }
                          className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <Plus aria-hidden="true" className="size-3.5" />
                        </button>
                      </div>

                      <p className="text-base font-bold text-foreground tabular-nums">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Summary */}
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>{t("cart.summaryTitle")}</CardTitle>
              <CardDescription>
                {t("cart.summaryDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <SummaryRow label={t("cart.items")} value={String(count)} />
              <SummaryRow label={t("cart.subtotal")} value={formatPrice(subtotal)} />
              <SummaryRow label={t("cart.deliveryCharge")} value="—" />
              <Separator />
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{t("cart.totalPayable")}</span>
                <span className="text-lg font-bold tabular-nums">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <Link
                href="/dashboard/customer/checkout"
                className={`${buttonVariants({ className: "mt-2 w-full" })} bg-primary text-primary-foreground hover:bg-primary/90`}
              >
                {t("cart.checkout")}
              </Link>
              <Link
                href="/shop"
                className={`${buttonVariants({
                  variant: "outline",
                  className: "w-full",
                })}`}
              >
                {t("common.continueShopping")}
              </Link>
            </CardContent>
          </Card>
        </div>
      )}
    </section>
  );
}
