"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";

import { RetryPaymentButton } from "@/components/payment/retry-payment-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * `/payment/fail` body: the order stays `unpaid` and the cart is left
 * untouched, so the customer can simply retry with the same order.
 */
export function PaymentFailView({ orderId }: { orderId?: string }) {
  const t = useTranslations("payment");

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle aria-hidden="true" className="size-8 text-destructive" />
        </span>
        <CardTitle className="text-2xl">{t("fail.title")}</CardTitle>
        <CardDescription>{t("fail.description")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {orderId ? <RetryPaymentButton orderId={orderId} className="flex-1" /> : null}
        <Button
          render={<Link href="/dashboard/customer/checkout" />}
          variant="outline"
          className="flex-1"
        >
          {t("backToCheckout")}
        </Button>
        <Button
          render={<Link href="/dashboard/customer/cart" />}
          variant="ghost"
          className="w-full sm:w-auto"
        >
          {t("myCart")}
        </Button>
      </CardContent>
    </Card>
  );
}
