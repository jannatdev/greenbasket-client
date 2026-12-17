import { MoreHorizontal, Search, Users } from "lucide-react";

import {
  DataTable,
  DataTableCard,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ManagerRow {
  id: string;
  name: string;
  email: string;
  store: string;
  isActive: boolean;
  joined: string;
}

const STATUS_ITEMS: Record<string, string> = {
  all: "All statuses",
  active: "Active",
  inactive: "Inactive",
};

const MANAGER_COLUMNS = [
  {
    key: "name",
    header: "Manager",
    cell: (row: ManagerRow) => (
      <span className="font-medium">{row.name}</span>
    ),
  },
  { key: "email", header: "Email", cell: (row: ManagerRow) => row.email },
  { key: "store", header: "Assigned store", cell: (row: ManagerRow) => row.store },
  {
    key: "status",
    header: "Status",
    cell: (row: ManagerRow) => (
      <Badge variant={row.isActive ? "secondary" : "destructive"}>
        {row.isActive ? "Active" : "Inactive"}
      </Badge>
    ),
  },
  { key: "joined", header: "Joined", cell: (row: ManagerRow) => row.joined },
  {
    key: "actions",
    header: <span className="sr-only">Actions</span>,
    className: "w-10",
    cell: (row: ManagerRow) => (
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${row.name}`}
          className="flex size-7 items-center justify-center rounded-md outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <MoreHorizontal aria-hidden="true" className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>View details</DropdownMenuItem>
          <DropdownMenuItem>
            {row.isActive ? "Deactivate" : "Activate"}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive">
            Remove manager
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
];

export default function AdminManagersPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Store Managers"
        description="Review registered store managers, activate or deactivate their accounts."
      />

      <DataTableCard
        title="All managers"
        description="Managers provisioned on the GreenBasket platform."
      >
        <div className="flex flex-col gap-3 pt-1 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder="Search by name or email"
              aria-label="Search managers"
              className="pl-8"
            />
          </div>
          <Select items={STATUS_ITEMS} defaultValue="all">
            <SelectTrigger aria-label="Filter by status" className="w-full sm:w-40">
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
          columns={MANAGER_COLUMNS}
          rows={[] as ManagerRow[]}
          rowKey={(row) => row.id}
          className="min-w-[52rem]"
          empty={{
            icon: Users,
            title: "No managers found",
            description:
              "Store managers who register on the platform will be listed here.",
            action: (
              <Button type="button" variant="outline" size="sm">
                Clear filters
              </Button>
            ),
          }}
        />
      </DataTableCard>
    </div>
  );
}
