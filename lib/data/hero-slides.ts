import type { StaticImageData } from "next/image";

import slide1 from "@/asset/slider_1.jpg";
import slide2 from "@/asset/slide-2.png";
import slide3 from "@/asset/slide-3.png";

/**
 * Closed set of slide ids — each id resolves its copy (`title`,
 * `description`, `imageAlt`) from the `home` namespace in
 * `messages/<locale>/home.json`.
 */
export type HeroSlideId =
  | "fresh-vegetables"
  | "seasonal-fruits"
  | "grocery-essentials";

export interface HeroSlide {
  id: HeroSlideId;
  ctaHref: string;
  image: StaticImageData;
}

/** The three original GreenBasket hero slides (text lives in `home.json`). */
export const heroSlides: HeroSlide[] = [
  {
    id: "fresh-vegetables",
    ctaHref: "/shop?category=vegetables",
    image: slide1,
  },
  {
    id: "seasonal-fruits",
    ctaHref: "/shop",
    image: slide2,
  },
  {
    id: "grocery-essentials",
    ctaHref: "/shop",
    image: slide3,
  },
];
