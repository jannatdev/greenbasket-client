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


export interface Product {
  _id: ObjectId;
  storeId: ObjectId;
  name: string;
  slug: string;
  categoryId: ObjectId;
  description: string;
  image: string;
  unit: string;
  price: number;
  discountPrice?: number;
  stock: number;
  isAvailable: boolean;
  createdAt: Date;
  updatedAt: Date;
}