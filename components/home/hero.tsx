"use client";

import { useTranslations } from "next-intl";

import { HeroSlider } from "@/components/home/hero-slider";

/**
 * Full-width hero: the promotional slider spans the entire page width.
 * (The grocery category sidebar that used to sit on the left is gone.)
 */
export function Hero() {
  const t = useTranslations("home");

  return (
    <section aria-label={t("hero.sectionLabel")} className="w-full">
      <HeroSlider />
    </section>
  );
}
