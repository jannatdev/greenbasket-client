import { ClipboardList, Search } from "lucide-react";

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
  customer: string;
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
  { key: "customer", header: "Customer", cell: (row: OrderRow) => row.customer },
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

export default function ManagerOrdersPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Orders"
        description="Track and update orders placed at your store."
      />

      <DataTableCard
        title="All orders"
        description="Orders assigned to your store."
      >
        <div className="flex flex-col gap-3 pt-1 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder="Search order ID or customer"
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
            icon: ClipboardList,
            title: "No orders found",
            description:
              "Orders placed at your store will show up here with their live status.",
          }}
        />
      </DataTableCard>
    </div>
  );
}
