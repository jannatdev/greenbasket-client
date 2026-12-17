import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Boxes,
  Clock,
  DollarSign,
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
  { key: "customer", header: "Customer" },
  { key: "items", header: "Items" },
  { key: "amount", header: "Amount" },
  { key: "status", header: "Status" },
  { key: "date", header: "Date" },
];

export default function ManagerOverviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Store Overview"
        description="Inventory and order statistics for your assigned store."
      />

      <StatGrid columns={4}>
        <StatCard label="Total products" value="—" icon={Boxes} />
        <StatCard label="Available products" value="—" icon={BadgeCheck} />
        <StatCard label="Low-stock products" value="—" icon={AlertTriangle} />
        <StatCard label="Out-of-stock" value="—" icon={Ban} />
        <StatCard label="Total orders" value="—" icon={Package} />
        <StatCard label="Pending orders" value="—" icon={Clock} />
        <StatCard label="Completed orders" value="—" icon={BadgeCheck} />
        <StatCard label="Total sales" value="—" icon={DollarSign} />
      </StatGrid>

      <DataTableCard
        title="Recent orders"
        description="Latest orders placed at your store."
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
              "Orders for your store will appear here as customers start checking out.",
          }}
        />
      </DataTableCard>
    </div>
  );
}
