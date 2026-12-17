import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { DataTable } from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface CartRow {
  id: string;
  name: string;
  unitPrice: string;
  quantity: number;
  total: string;
}

const CART_COLUMNS = [
  {
    key: "name",
    header: "Product",
    cell: (row: CartRow) => <span className="font-medium">{row.name}</span>,
  },
  { key: "price", header: "Unit price", cell: (row: CartRow) => row.unitPrice },
  { key: "quantity", header: "Quantity", cell: (row: CartRow) => row.quantity },
  { key: "total", header: "Total", cell: (row: CartRow) => row.total },
];

const SUMMARY_ROWS = [
  { label: "Subtotal" },
  { label: "Discount" },
  { label: "Delivery charge" },
];

export default function CustomerCartPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Cart"
        description="Review your items before heading to checkout."
        actions={
          <Link href="/shop" className={buttonVariants({ variant: "outline" })}>
            Continue shopping
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Cart items</CardTitle>
            <CardDescription>
              Items are reserved only after the order is placed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={CART_COLUMNS}
              rows={[] as CartRow[]}
              rowKey={(row) => row.id}
              className="min-w-[36rem]"
              empty={{
                icon: ShoppingCart,
                title: "Your cart is empty",
                description:
                  "Add fresh groceries from the shop and they will show up here.",
                action: (
                  <Link
                    href="/shop"
                    className={buttonVariants({ size: "sm" })}
                  >
                    Browse products
                  </Link>
                ),
              }}
            />
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Order summary</CardTitle>
            <CardDescription>Estimated totals for this cart.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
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
            <Link
              href="/dashboard/customer/checkout"
              aria-disabled="true"
              className={`${buttonVariants({ className: "mt-2 w-full" })} pointer-events-none opacity-60`}
            >
              Proceed to checkout
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
