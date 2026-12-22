
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  Wallet,
  Truck,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";

const features = [
  {
    title: "Fresh & Quality Products",
    description:
      "Enjoy fresh and carefully selected products with guaranteed quality.",
    icon: BadgeCheck,
  },
  {
    title: "Affordable Prices",
    description:
      "Get your everyday essentials at prices that fit your budget.",
    icon: Wallet,
  },
  {
    title: "Fast Home Delivery",
    description:
      "Get your favorite products delivered quickly to your doorstep.",
    icon: Truck,
  },
  {
    title: "Secure Payment System",
    description:
      "Shop with confidence using our safe and secure payment system.",
    icon: ShieldCheck,
  },
];

export default function WhyChooseUs() {
  return (
    <section className="w-full bg-white py-16 md:py-24">
      <div className="container mx-auto px-4">

        {/* Section Heading */}
        <div className="mb-14 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Why Choose{" "}
            <span className="text-lime-600">
              GreenBasket?
            </span>
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-500 md:text-base">
            We make your everyday shopping easier, fresher,
            and more affordable with quality products and
            reliable service.
          </p>
        </div>

        {/* Main Content */}
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-[0.9fr_1.6fr]">

          {/* Left Side - Image */}
          <div className="relative flex items-center justify-center">
            <div className="absolute h-64 w-64 rounded-full bg-lime-50 sm:h-80 sm:w-80" />

            <Image
              src="/image.webp"
              alt="GreenBasket fresh grocery shopping basket"
              width={650}
              height={550}
              priority
              className="relative z-10 h-auto w-full max-w-[480px] object-contain"
            />
          </div>

          {/* Right Side - Features */}
          <div className="flex flex-col items-center">

            <div className="grid w-full grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4 md:gap-5">

              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="group flex flex-col items-center text-center"
                  >
                    {/* Feature Icon */}
                    <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-50 text-lime-600 transition-all duration-300 group-hover:-translate-y-1 group-hover:bg-lime-500 group-hover:text-white">
                      <Icon
                        size={34}
                        strokeWidth={1.6}
                      />
                    </div>

                    {/* Feature Title */}
                    <h3 className="text-sm font-bold leading-6 text-gray-800 transition-colors group-hover:text-lime-600 lg:text-base">
                      {feature.title}
                    </h3>

                    {/* Feature Description */}
                    <p className="mt-2 text-xs leading-6 text-gray-500 lg:text-sm">
                      {feature.description}
                    </p>
                  </div>
                );
              })}

            </div>

            {/* Shop Now Button */}
            <Button
            
              className="mt-10 h-12 rounded-md bg-lime-500 px-10 text-sm font-semibold text-white shadow-sm transition-all hover:bg-lime-600 hover:shadow-md"
            >
              <Link href="/products">
                SHOP NOW
              </Link>
            </Button>

          </div>
        </div>
      </div>
    </section>
  );
}
