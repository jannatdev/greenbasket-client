"use client";

import { Gem, HandCoins, Handshake, PackageCheck } from "lucide-react";

/**
 * Homepage "Why Choose" band. Colors come from the theme tokens
 * (`bg-primary` band, `text-foreground` heading) so the section shares
 * the page's cream background and green accents like every other section.
 */
const features = [
  {
    title: "Payment Only Online",
    description: "We prepared special discounts you on grocery products.",
    icon: HandCoins,
  },
  {
    title: "Everyday New Stocks",
    description: "We prepared special discounts you on grocery products.",
    icon: Handshake,
  },
  {
    title: "Best Quality Assurance",
    description: "We prepared special discounts you on grocery products.",
    icon: Gem,
  },
  {
    title: "Delivery Within 30 Mins",
    description: "We prepared special discounts you on grocery products.",
    icon: PackageCheck,
  },
];

/**
 * "Why Choose GreenBasket?" — heading over a full-width green band that
 * lists four highlights (icon in a white circle → title → copy), one per
 * column on desktop and stacked on mobile. The old basket image and the
 * section paragraph are gone.
 */
export default function WhyChooseUs() {
  return (
    <section className="w-full py-16 md:py-24">
      {/* Section heading. */}
      <div className="mx-auto mb-10 max-w-7xl px-4 text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Why Choose{" "}
          <span className="text-primary">GreenBasket?</span>
        </h2>
      </div>

      {/* Full-bleed feature band. */}
      <div className="w-full bg-primary py-8 md:py-10">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-7 px-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div key={feature.title} className="flex items-center gap-4">
                {/* Cream circle with the primary-green icon. */}
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-background">
                  <Icon
                    aria-hidden="true"
                    size={26}
                    strokeWidth={1.8}
                    className="text-primary"
                  />
                </span>

                <div className="min-w-0">
                  <h3 className="text-base font-bold leading-6 text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-1 text-sm leading-5 text-white/90">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
