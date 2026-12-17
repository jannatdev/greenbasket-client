import {
  Apple,
  Carrot,
  Cookie,
  Croissant,
  CupSoda,
  Fish,
  Milk,
  Wheat,
} from "lucide-react";

import type { Category } from "@/lib/types";

/**
 * Grocery categories used by the homepage hero sidebar.
 * Replace with the /api/categories response once the backend module is ready.
 */
export const categories: Category[] = [
  { slug: "vegetables", name: "Vegetables", icon: Carrot },
  { slug: "fruits", name: "Fresh Fruits", icon: Apple },
  { slug: "dairy-eggs", name: "Dairy & Eggs", icon: Milk },
  { slug: "bakery", name: "Bakery", icon: Croissant },
  { slug: "meat-fish", name: "Meat & Fish", icon: Fish },
  { slug: "beverages", name: "Beverages", icon: CupSoda },
  { slug: "snacks", name: "Snacks", icon: Cookie },
  { slug: "pantry", name: "Pantry Staples", icon: Wheat },
];
