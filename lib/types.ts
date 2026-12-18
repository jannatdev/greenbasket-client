import type { ObjectId } from "mongodb";
import type { LucideIcon } from "lucide-react";

/**
 * Role values match the Better Auth `role` additional field defined in
 * `lib/auth.ts` (`normal-user` | `store-manager`, with `admin` reserved
 * for platform administrators).
 */
export type UserRole = "admin" | "normal-user" | "store-manager";

/**
 * Authenticated user derived from the Better Auth session
 * (see `contexts/auth-context.tsx`).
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


export interface User {
  _id: ObjectId;
  name: string;
  email: string;
  image?: string;
  role: UserRole;
  isActive: boolean;
  storeId?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}


export interface Store {
  _id: ObjectId;
  storeName: string;
  description: string;
  address: string;
  managerId: ObjectId;
  image?: string;
  isActive: boolean;
  createdAt: Date;
}


/**
 * Product as serialized by the Express API (`GET /api/v1/products`).
 * Ids and dates arrive as JSON strings on the client.
 */
export interface Product {
  _id: string;
  storeId?: string;
  name: string;
  slug: string;
  /** Category slug, e.g. "fruits" (see `lib/data/categories.ts`). */
  category: string;
  description: string;
  image: string;
  unit: string;
  price: number;
  discountPrice?: number;
  stock: number;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}