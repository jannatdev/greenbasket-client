"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { XCircle } from "lucide-react";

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
 * `/payment/cancel` body: the order stays `unpaid` and the cart keeps
 * every item, so retrying needs no clean-up.
 */
export function PaymentCancelView({ orderId }: { orderId?: string }) {
  const t = useTranslations("payment");

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-muted">
          <XCircle aria-hidden="true" className="size-8 text-muted-foreground" />
        </span>
        <CardTitle className="text-2xl">{t("cancel.title")}</CardTitle>
        <CardDescription>{t("cancel.description")}</CardDescription>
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
