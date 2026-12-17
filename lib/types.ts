import type { LucideIcon } from "lucide-react";

export type UserRole = "admin" | "manager" | "customer";

/**
 * Placeholder session shape. Replace with the Better Auth session
 * once authentication is implemented.
 */
export interface AuthUser {
  name: string;
  email?: string;
  role: UserRole;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Category {
  slug: string;
  name: string;
  icon: LucideIcon;
}

export interface NavLink {
  label: string;
  href: string;
}
