import { Package, Search } from "lucide-react";

import {
  DataTable,
  DataTableCard,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface OrderRow {
  id: string;
  store: string;
  items: string;
  amount: string;
  status: "pending" | "processing" | "delivered" | "cancelled";
  date: string;
}

const STATUS_ITEMS: Record<string, string> = {
  all: "All statuses",
  pending: "Pending",
  processing: "Processing",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const ORDER_COLUMNS = [
  {
    key: "id",
    header: "Order",
    cell: (row: OrderRow) => <span className="font-medium">{row.id}</span>,
  },
  { key: "store", header: "Store", cell: (row: OrderRow) => row.store },
  { key: "items", header: "Items", cell: (row: OrderRow) => row.items },
  { key: "amount", header: "Amount", cell: (row: OrderRow) => row.amount },
  {
    key: "status",
    header: "Status",
    cell: (row: OrderRow) => (
      <Badge
        variant={
          row.status === "delivered"
            ? "secondary"
            : row.status === "cancelled"
              ? "destructive"
              : "outline"
        }
      >
        {row.status}
      </Badge>
    ),
  },
  { key: "date", header: "Date", cell: (row: OrderRow) => row.date },
];

export default function CustomerOrdersPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Orders"
        description="Track every order you have placed on GreenBasket."
      />

      <DataTableCard
        title="Order history"
        description="All orders linked to your account."
      >
        <div className="flex flex-col gap-3 pt-1 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder="Search order ID or store"
              aria-label="Search orders"
              className="pl-8"
            />
          </div>
          <Select items={STATUS_ITEMS} defaultValue="all">
            <SelectTrigger
              aria-label="Filter by status"
              className="w-full sm:w-44"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_ITEMS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <DataTable
          columns={ORDER_COLUMNS}
          rows={[] as OrderRow[]}
          rowKey={(row) => row.id}
          className="min-w-[52rem]"
          empty={{
            icon: Package,
            title: "No orders found",
            description:
              "Orders you place will appear here with their live status and history.",
          }}
        />
      </DataTableCard>
    </div>
  );
}
