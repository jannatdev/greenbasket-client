import {
  BadgeCheck,
  Boxes,
  Clock,
  DollarSign,
  Package,
  Store,
  UserCog,
  Users,
} from "lucide-react";

import {
  DataTable,
  DataTableCard,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatGrid } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";

/** Placeholder rows until dashboard aggregations are implemented. */
const RECENT_ORDER_COLUMNS = [
  { key: "id", header: "Order" },
  { key: "customer", header: "Customer" },
  { key: "store", header: "Store" },
  { key: "amount", header: "Amount" },
  { key: "status", header: "Status" },
  { key: "date", header: "Date" },
];

export default function AdminOverviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Admin Overview"
        description="Platform-wide statistics for users, stores, orders and revenue."
        actions={
          <Badge variant="outline" className="gap-1.5 px-3 py-1">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-primary"
            />
            All systems operational
          </Badge>
        }
      />

      <StatGrid columns={4}>
        <StatCard label="Total customers" value="—" icon={Users} />
        <StatCard label="Total managers" value="—" icon={UserCog} />
        <StatCard label="Total stores" value="—" icon={Store} />
        <StatCard label="Total products" value="—" icon={Boxes} />
        <StatCard label="Total orders" value="—" icon={Package} />
        <StatCard label="Pending orders" value="—" icon={Clock} />
        <StatCard label="Delivered orders" value="—" icon={BadgeCheck} />
        <StatCard label="Successful revenue" value="—" icon={DollarSign} />
      </StatGrid>

      <DataTableCard
        title="Recent orders"
        description="Latest orders placed across all stores."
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
              "Orders placed by customers will appear here as soon as they start rolling in.",
          }}
        />
      </DataTableCard>
    </div>
  );
}
