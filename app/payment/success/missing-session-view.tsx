"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * `/payment/success` fallback when the redirect carried no Stripe session
 * id, so the payment cannot be verified.
 */
export function MissingSessionView() {
  const t = useTranslations("payment");

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="items-center text-center">
        <CardTitle className="text-2xl">{t("missingReference.title")}</CardTitle>
        <CardDescription>{t("missingReference.description")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 sm:flex-row">
        <Button render={<Link href="/dashboard/customer/orders" />} className="flex-1">
          {t("myOrders")}
        </Button>
        <Button render={<Link href="/dashboard/customer/checkout" />} variant="outline" className="flex-1">
          {t("backToCheckout")}
        </Button>
      </CardContent>
    </Card>
  );
}
