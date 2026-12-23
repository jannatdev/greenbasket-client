import { HeroSlider } from "@/components/home/hero-slider";

/**
 * Full-width hero: the promotional slider spans the entire page width.
 * (The grocery category sidebar that used to sit on the left is gone.)
 */
export function Hero() {
  return (
    <section aria-label="Featured grocery offers" className="w-full">
      <HeroSlider />
    </section>
  );
}
