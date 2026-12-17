import { notFound } from "next/navigation";

import { PagePlaceholder } from "@/components/shared/page-placeholder";

const ROLES = ["admin", "manager", "customer"] as const;

export function generateStaticParams() {
  return ROLES.map((role) => ({ role }));
}

const DESCRIPTIONS: Record<(typeof ROLES)[number], string> = {
  admin: "Platform overview, managers, stores, categories, transactions and analytics.",
  manager: "Store overview, product management, inventory and order handling.",
  customer: "Order overview, cart, checkout, order history and profile.",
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
      title={`${validRole.charAt(0).toUpperCase()}${validRole.slice(1)} Dashboard`}
      description={DESCRIPTIONS[validRole]}
    />
  );
}
