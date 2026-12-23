import { FeaturedProducts } from "@/components/home/featured-products";
import { Hero } from "@/components/home/hero";
import { SpecialOffers } from "@/components/home/special-offers";
import WhyChooseUs from "@/components/Why-Choose";

export default function Home() {
  return (
    <div className="pb-16">
      <Hero />
      <WhyChooseUs/>
      <FeaturedProducts />
      <SpecialOffers />
    </div>
  );
}
