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
  /** Better Auth user id - stored on orders as the owning customer. */
  id?: string;
  name: string;
  email?: string;
  /** Profile avatar image URL when set. */
  image?: string;
  /** Optional contact number when stored on the user profile. */
  phone?: string;
  role: UserRole;
}

export interface CartItem {
  productId: string;
  name: string;
  /** Price the customer pays (discount price when the product has one). */
  price: number;
  /**
   * Regular, undiscounted price. Present when the product had a discount,
   * so the checkout preview can show the same subtotal/discount the
   * server computes for the order.
   */
  regularPrice?: number;
  quantity: number;
  /** Display data carried with the item so cart rows never need a refetch. */
  image?: string;
  unit?: string;
  /** Remaining stock at the last sync — caps the quantity stepper. */
  stock?: number;
  /** False when the product was disabled while it sat in the cart. */
  isAvailable?: boolean;
  /** Store the product belongs to (joined by the cart API). */
  storeId?: string;
  storeName?: string;
}

export interface Category {
  slug: string;
  name: string;
  icon: LucideIcon;
}

/**
 * Translation key of a primary-nav link (`messages/<locale>/nav.json` →
 * `links`). Keeping the key on the link lets every consumer render the
 * label in the active language instead of hardcoding English.
 */
export type NavLinkKey =
  | "dashboard"
  | "home"
  | "login"
  | "register"
  | "shop";

export interface NavLink {
  key: NavLinkKey;
  /** English label — fallback for non-i18n contexts. */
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
  /** URL-friendly store identifier used in public shop links. */
  slug: string;
  description: string;
  address: string;
  phone?: string;
  managerId: ObjectId;
  image?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Store summary embedded in a product response by
 * `GET /api/v1/products/:id` when the product is linked to a store.
 */
export interface ProductStore {
  _id: string;
  storeName: string;
  slug?: string;
  description?: string;
  address?: string;
  image?: string;
  isActive?: boolean;
}


/**
 * Product as serialized by the Express API (`GET /api/v1/products`).
 * Ids and dates arrive as JSON strings on the client.
 */
export interface Product {
  _id: string;
  storeId?: string;
  /** Present when the product is linked to a store (see `ProductStore`). */
  store?: ProductStore;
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