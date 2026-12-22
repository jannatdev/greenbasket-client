import { FeaturedProducts } from "@/components/home/featured-products";
import { Hero } from "@/components/home/hero";

export default function Home() {
  return (
    <div className="pb-16">
      <Hero />
      <FeaturedProducts />
    </div>
  );
}
