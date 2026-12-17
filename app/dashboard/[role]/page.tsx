import { notFound } from "next/navigation";

import { PagePlaceholder } from "@/components/shared/page-placeholder";

/** Must match the role values defined in lib/auth.ts / lib/types.ts. */
const ROLES = ["admin", "normal-user", "store-manager"] as const;

export function generateStaticParams() {
  return ROLES.map((role) => ({ role }));
}

const LABELS: Record<(typeof ROLES)[number], string> = {
  admin: "Admin",
  "normal-user": "Normal User",
  "store-manager": "Store Manager",
};

const DESCRIPTIONS: Record<(typeof ROLES)[number], string> = {
  admin: "Platform overview, managers, stores, categories, transactions and analytics.",
  "normal-user": "Order overview, cart, checkout, order history and profile.",
  "store-manager":
    "Store overview, product management, inventory and order handling.",
};

export default async function DashboardPage(
  props: PageProps<"/dashboard/[role]">
) {
  const { role } = await props.params;

  if (!ROLES.includes(role as (typeof ROLES)[number])) {
    notFound();
  }

  const validRole = role as (typeof ROLES)[number];

  return (
    <PagePlaceholder
      title={`${LABELS[validRole]} Dashboard`}
      description={DESCRIPTIONS[validRole]}
    />
  );
}
