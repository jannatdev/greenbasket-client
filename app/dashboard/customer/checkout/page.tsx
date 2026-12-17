import { Package } from "lucide-react";

import { CheckoutForm } from "@/components/dashboard/checkout-form";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const SUMMARY_ROWS = [
  { label: "Subtotal" },
  { label: "Discount" },
  { label: "Delivery charge" },
];

export default function CustomerCheckoutPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Checkout"
        description="Confirm your delivery details and choose a payment method."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CheckoutForm />
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Order summary</CardTitle>
            <CardDescription>Review items before placing the order.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <EmptyState
              icon={Package}
              title="No items to review"
              description="Add products to your cart to see them here."
              className="border-0 bg-transparent py-5"
            />
            <div className="flex flex-col gap-3 border-t pt-3">
              {SUMMARY_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-medium tabular-nums">—</span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 border-t pt-3">
                <span className="font-medium">Total payable</span>
                <span className="text-lg font-bold tabular-nums">—</span>
              </div>
            </div>
            <Button
              type="button"
              disabled
              className="mt-2 w-full bg-primary text-primary-foreground"
            >
              Place order
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Payment is verified on the server before confirmation.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
