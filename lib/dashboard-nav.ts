import type { LucideIcon } from "lucide-react";
import {
  ClipboardList,
  CreditCard,
  Heart,
  LayoutDashboard,
  Package,
  PackagePlus,
  Receipt,
  ShoppingCart,
  Store,
  UserRound,
  Users,
} from "lucide-react";

import type { UserRole } from "@/lib/types";

/**
 * URL segment of each role's dashboard area.
 *
 * Better Auth keeps `normal-user` as the stored role value (lib/auth.ts),
 * while the dashboard uses the clearer `customer` segment for that role.
 */
export type DashboardSlug = "admin" | "store-manager" | "customer";

/** i18n message key of a nav label under the `dashboard` namespace. */
export type DashboardNavItemLabelKey =
  | "overview"
  | "managers"
  | "transactions"
  | "profile"
  | "myStore"
  | "products"
  | "addProduct"
  | "orders"
  | "myCart"
  | "wishlist"
  | "checkout"
  | "myOrders";

export interface DashboardNavItem {
  /** English fallback label (kept for non-i18n consumers). */
  label: string;
  /** Key into `dashboard.navItems.*` — translate with `t(\`navItems.${item.labelKey}\`)`. */
  labelKey: DashboardNavItemLabelKey;
  href: string;
  icon: LucideIcon;
  /** Match the pathname exactly (used by overview links). */
  exact?: boolean;
}

export interface DashboardNav {
  slug: DashboardSlug;
  /** Display name of the role, e.g. "Store Manager". */
  roleLabel: string;
  /** Path of the role dashboard overview, e.g. `/dashboard/customer`. */
  rootHref: string;
  items: DashboardNavItem[];
}

/** Maps the stored auth role onto its dashboard URL segment. */
export const DASHBOARD_SLUGS: Record<UserRole, DashboardSlug> = {
  admin: "admin",
  "store-manager": "store-manager",
  "normal-user": "customer",
};

/** Human readable role names used across the dashboard UI. */
export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  "store-manager": "Store Manager",
  "normal-user": "Customer",
};

/** Root path of the dashboard area for a role, e.g. `/dashboard/customer`. */
export function dashboardRoot(role: UserRole): string {
  return `/dashboard/${DASHBOARD_SLUGS[role]}`;
}

/** Path of the profile page inside a role's dashboard, e.g. `/dashboard/customer/profile`. */
export function dashboardProfile(role: UserRole): string {
  return `${dashboardRoot(role)}/profile`;
}

const ADMIN_NAV: DashboardNavItem[] = [
  {
    label: "Overview",
    labelKey: "overview",
    href: "/dashboard/admin",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Managers",
    labelKey: "managers",
    href: "/dashboard/admin/managers",
    icon: Users,
  },
  {
    label: "Transactions",
    labelKey: "transactions",
    href: "/dashboard/admin/transactions",
    icon: Receipt,
  },
  {
    label: "Profile",
    labelKey: "profile",
    href: "/dashboard/admin/profile",
    icon: UserRound,
  },
];

const MANAGER_NAV: DashboardNavItem[] = [
  {
    label: "Overview",
    labelKey: "overview",
    href: "/dashboard/store-manager",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "My Store",
    labelKey: "myStore",
    href: "/dashboard/store-manager/store",
    icon: Store,
  },
  {
    label: "Products",
    labelKey: "products",
    href: "/dashboard/store-manager/products",
    icon: Package,
  },
  {
    label: "Add Product",
    labelKey: "addProduct",
    href: "/dashboard/store-manager/products/add",
    icon: PackagePlus,
  },
  {
    label: "Orders",
    labelKey: "orders",
    href: "/dashboard/store-manager/orders",
    icon: ClipboardList,
  },
  {
    label: "Profile",
    labelKey: "profile",
    href: "/dashboard/store-manager/profile",
    icon: UserRound,
  },
];

const CUSTOMER_NAV: DashboardNavItem[] = [
  {
    label: "Overview",
    labelKey: "overview",
    href: "/dashboard/customer",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "My Cart",
    labelKey: "myCart",
    href: "/dashboard/customer/cart",
    icon: ShoppingCart,
  },
  {
    label: "Wishlist",
    labelKey: "wishlist",
    href: "/wishlist",
    icon: Heart,
  },
  {
    label: "Checkout",
    labelKey: "checkout",
    href: "/dashboard/customer/checkout",
    icon: CreditCard,
  },
  {
    label: "My Orders",
    labelKey: "myOrders",
    href: "/dashboard/customer/orders",
    icon: Package,
  },
  {
    label: "Profile",
    labelKey: "profile",
    href: "/dashboard/customer/profile",
    icon: UserRound,
  },
];

/** Role-specific navigation. Never mix items between roles. */
export const DASHBOARD_NAV: Record<DashboardSlug, DashboardNav> = {
  admin: {
    slug: "admin",
    roleLabel: "Admin",
    rootHref: "/dashboard/admin",
    items: ADMIN_NAV,
  },
  "store-manager": {
    slug: "store-manager",
    roleLabel: "Store Manager",
    rootHref: "/dashboard/store-manager",
    items: MANAGER_NAV,
  },
  customer: {
    slug: "customer",
    roleLabel: "Customer",
    rootHref: "/dashboard/customer",
    items: CUSTOMER_NAV,
  },
};

export function getDashboardNav(slug: DashboardSlug): DashboardNav {
  return DASHBOARD_NAV[slug];
}

/** Turns an unknown URL segment into a readable breadcrumb label. */
export function prettifySegment(segment: string): string {
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
