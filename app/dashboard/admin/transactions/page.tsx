import { Receipt, Search } from "lucide-react";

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

interface TransactionRow {
  id: string;
  orderId: string;
  amount: string;
  method: string;
  status: "success" | "pending" | "failed";
  date: string;
}

const STATUS_ITEMS: Record<string, string> = {
  all: "All statuses",
  success: "Successful",
  pending: "Pending",
  failed: "Failed",
};

const TRANSACTION_COLUMNS = [
  {
    key: "id",
    header: "Transaction",
    cell: (row: TransactionRow) => (
      <span className="font-medium">{row.id}</span>
    ),
  },
  { key: "order", header: "Order", cell: (row: TransactionRow) => row.orderId },
  {
    key: "amount",
    header: "Amount",
    cell: (row: TransactionRow) => row.amount,
  },
  { key: "method", header: "Method", cell: (row: TransactionRow) => row.method },
  {
    key: "status",
    header: "Status",
    cell: (row: TransactionRow) => (
      <Badge
        variant={
          row.status === "success"
            ? "secondary"
            : row.status === "failed"
              ? "destructive"
              : "outline"
        }
      >
        {row.status}
      </Badge>
    ),
  },
  { key: "date", header: "Date", cell: (row: TransactionRow) => row.date },
];

export default function AdminTransactionsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Transactions"
        description="Payment records for every order processed through GreenBasket."
      />

      <DataTableCard
        title="All transactions"
        description="SSLCommerz and cash-on-delivery payment records."
      >
        <div className="flex flex-col gap-3 pt-1 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder="Search transaction or order ID"
              aria-label="Search transactions"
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
          columns={TRANSACTION_COLUMNS}
          rows={[] as TransactionRow[]}
          rowKey={(row) => row.id}
          className="min-w-[52rem]"
          empty={{
            icon: Receipt,
            title: "No transactions found",
            description:
              "Verified payments will appear here once customers start checking out.",
          }}
        />
      </DataTableCard>
    </div>
  );
}
