import {
  Ban,
  BadgeCheck,
  Clock,
  Package,
} from "lucide-react";

import {
  DataTable,
  DataTableCard,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatGrid } from "@/components/dashboard/stat-card";

const RECENT_ORDER_COLUMNS = [
  { key: "id", header: "Order" },
  { key: "store", header: "Store" },
  { key: "items", header: "Items" },
  { key: "amount", header: "Amount" },
  { key: "status", header: "Status" },
  { key: "date", header: "Date" },
];

export default function CustomerOverviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Welcome back"
        description="A quick look at your orders and shopping activity."
      />

      <StatGrid columns={4}>
        <StatCard label="Total orders" value="—" icon={Package} />
        <StatCard label="Pending orders" value="—" icon={Clock} />
        <StatCard label="Completed orders" value="—" icon={BadgeCheck} />
        <StatCard label="Cancelled orders" value="—" icon={Ban} />
      </StatGrid>

      <DataTableCard
        title="Recent orders"
        description="Your latest orders across all stores."
      >
        <DataTable
          columns={RECENT_ORDER_COLUMNS.map((column) => ({
            key: column.key,
            header: column.header,
            cell: () => "—",
          }))}
          rows={[]}
          rowKey={(_, index) => String(index)}
          className="min-w-[44rem]"
          empty={{
            icon: Package,
            title: "No orders yet",
            description:
              "Your orders will appear here once you complete your first checkout.",
          }}
        />
      </DataTableCard>
    </div>
  );
}
