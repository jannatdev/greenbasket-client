import { FeaturedProducts } from "@/components/home/featured-products";
import { Hero } from "@/components/home/hero";
import { Newsletter } from "@/components/home/newsletter";
import { SpecialOffers } from "@/components/home/special-offers";
import WhyChooseUs from "@/components/home/Why-Choose";

export default function Home() {
  return (
    <div className="pb-16">
      <Hero />
      <WhyChooseUs/>
      <FeaturedProducts />
      <SpecialOffers />
      <Newsletter />
    </div>
  );
}
