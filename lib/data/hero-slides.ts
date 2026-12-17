import type { StaticImageData } from "next/image";

import slide1 from "@/asset/slider_1.jpg";
import slide2 from "@/asset/slide-2.png";
import slide3 from "@/asset/slide-3.png";

export interface HeroSlide {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  image: StaticImageData;
  imageAlt: string;
}

/** The three original GreenBasket hero slides. */
export const heroSlides: HeroSlide[] = [
  {
    id: "fresh-vegetables",
    title: "Fresh Vegetables, Straight From Nature",
    description:
      "Bring home farm-fresh vegetables and enjoy healthier meals every day.",
    ctaLabel: "Shop Vegetables",
    ctaHref: "/shop?category=vegetables",
    image: slide1,
    imageAlt: "Farmer holding a basket full of fresh vegetables",
  },
  {
    id: "seasonal-fruits",
    title: "Nature's Sweetest Fruits, Delivered Fresh",
    description:
      "Discover delicious seasonal fruits, handpicked to bring freshness to your family.",
    ctaLabel: "Explore Fruits",
    ctaHref: "/shop?category=fruits",
    image: slide2,
    imageAlt: "Paper bag filled with fresh fruits and vegetables",
  },
  {
    id: "grocery-essentials",
    title: "Everything You Need, All in One Basket",
    description:
      "Shop your everyday grocery essentials with convenience, quality, and affordable prices.",
    ctaLabel: "Start Shopping",
    ctaHref: "/shop",
    image: slide3,
    imageAlt: "Everyday grocery essentials packed in a paper bag",
  },
];
