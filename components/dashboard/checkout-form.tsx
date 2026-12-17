"use client";

import { CreditCard, Truck, Wallet } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";

const PAYMENT_OPTIONS = [
  {
    value: "cod",
    label: "Cash on Delivery",
    description: "Pay the rider in cash when your order arrives.",
    icon: Truck,
  },
  {
    value: "sslcommerz",
    label: "SSLCommerz",
    description: "Pay securely with card, mobile banking or internet banking.",
    icon: CreditCard,
  },
] as const;

/**
 * UI-only checkout form: delivery details plus payment method.
 * Submission, validation and totals are added in a later phase.
 */
export function CheckoutForm() {
  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      className="flex flex-col gap-6"
    >
      <Card>
        <CardHeader>
          <CardTitle>Delivery information</CardTitle>
          <CardDescription>
            Where should we deliver your groceries?
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="checkout-name">Full name</Label>
            <Input
              id="checkout-name"
              name="name"
              placeholder="Receiver name"
              autoComplete="name"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="checkout-phone">Contact number</Label>
            <Input
              id="checkout-phone"
              name="phone"
              type="tel"
              placeholder="+880 1XXX-XXXXXX"
              autoComplete="tel"
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="checkout-address">Delivery address</Label>
            <Textarea
              id="checkout-address"
              name="address"
              rows={3}
              placeholder="House, road, area, city"
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="checkout-notes">Delivery notes (optional)</Label>
            <Input
              id="checkout-notes"
              name="notes"
              placeholder="Landmark, gate code, best time to call…"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment method</CardTitle>
          <CardDescription>Choose how you would like to pay.</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup defaultValue="cod" className="gap-4">
            {PAYMENT_OPTIONS.map((option) => (
              <div key={option.value} className="flex items-start gap-3">
                <RadioGroupItem
                  value={option.value}
                  id={`payment-${option.value}`}
                  className="mt-0.5"
                />
                <div className="grid gap-1">
                  <Label
                    htmlFor={`payment-${option.value}`}
                    className="cursor-pointer gap-2"
                  >
                    <option.icon aria-hidden="true" className="size-4 text-primary" />
                    {option.label}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {option.description}
                  </p>
                </div>
              </div>
            ))}
          </RadioGroup>

          <div className="mt-5 flex items-center gap-2 rounded-lg bg-accent/60 p-3 text-xs text-accent-foreground">
            <Wallet aria-hidden="true" className="size-4 shrink-0" />
            Payment is verified on the server before an order is confirmed.
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
