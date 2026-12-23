"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { ShoppingBasket } from "lucide-react";

import { heroSlides } from "@/lib/data/hero-slides";
import { Button } from "@/components/ui/button";

const AUTO_SLIDE_INTERVAL = 5000;

/**
 * Right column of the hero: automatic promotional slider with manual
 * pagination, animated with Framer Motion.
 */
export function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion() ?? false;

  const slideCount = heroSlides.length;
  const slide = heroSlides[index];

  const goTo = useCallback(
    (target: number) => setIndex(((target % slideCount) + slideCount) % slideCount),
    [slideCount]
  );

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % slideCount);
    }, AUTO_SLIDE_INTERVAL);
    return () => clearInterval(timer);
  }, [paused, index, slideCount]);

  const slideVariants: Variants = {
    hidden: { opacity: 0, x: reduceMotion ? 0 : 48 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.55,
        ease: "easeOut",
        staggerChildren: reduceMotion ? 0 : 0.09,
        delayChildren: reduceMotion ? 0 : 0.12,
      },
    },
    exit: {
      opacity: 0,
      x: reduceMotion ? 0 : -36,
      transition: { duration: reduceMotion ? 0 : 0.4, ease: "easeIn" },
    },
  };

  const textVariants: Variants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.5 },
    },
  };

  return (
    <div
      aria-roledescription="carousel"
      aria-label="GreenBasket promotions"
      className="relative min-h-[420px] w-full overflow-hidden bg-card sm:min-h-[460px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <AnimatePresence>
        <motion.div
          key={slide.id}
          variants={slideVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="absolute inset-0"
        >
          <Image
            src={slide.image}
            alt={slide.imageAlt}
            fill
            priority={index === 0}
            sizes="100vw"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-r from-background/90 via-background/45 to-transparent"
          />

          {/* Copy sits in the same 1200px container as the sections below. */}
          <div className="relative z-10 flex h-full items-center px-4 py-10 sm:px-6">
            <div className="mx-auto w-full max-w-[1200px]">
              <div className="max-w-lg">
              <motion.h2
                variants={textVariants}
                className="text-[26px] leading-[1.15] font-extrabold tracking-tight text-foreground sm:text-3xl md:text-4xl lg:text-[40px]"
              >
                {slide.title}
              </motion.h2>
              <motion.p
                variants={textVariants}
                className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground md:text-base"
              >
                {slide.description}
              </motion.p>
              <motion.div variants={textVariants} className="mt-6">
                <Button
                  size="lg"
                  className="gap-2 rounded-full px-6 font-semibold"
                  render={<Link href={slide.ctaHref} />}
                >
                  <ShoppingBasket aria-hidden="true" className="size-4" />
                  {slide.ctaLabel}
                </Button>
              </motion.div>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Manual pagination */}
      <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
        {heroSlides.map((item, itemIndex) => {
          const active = itemIndex === index;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(itemIndex)}
              aria-label={`Go to slide ${itemIndex + 1}: ${item.title}`}
              aria-current={active ? "true" : undefined}
              className="flex h-3 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              {active ? (
                reduceMotion ? (
                  <span className="h-2.5 w-7 rounded-full bg-primary" />
                ) : (
                  <motion.span
                    layoutId="hero-slide-indicator"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="h-2.5 w-7 rounded-full bg-primary"
                  />
                )
              ) : (
                <span className="size-2.5 rounded-full bg-primary/30 transition-colors hover:bg-primary/60" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
