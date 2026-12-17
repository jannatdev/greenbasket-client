import { CategorySidebar } from "@/components/home/category-sidebar";
import { HeroSlider } from "@/components/home/hero-slider";

/**
 * Two-column hero following the reference layout:
 * left = grocery category sidebar, right = promotional slider.
 */
export function Hero() {
  return (
    <section
      aria-label="Featured grocery offers"
      className="mx-auto w-full max-w-[1200px] px-4 pt-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-5">
        <CategorySidebar />
        <HeroSlider />
      </div>
    </section>
  );
}
