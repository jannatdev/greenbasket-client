"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { AlertTriangle, ArrowRight, Package, Tag } from "lucide-react";

import { fetchProducts } from "@/lib/api/products";
import { discountPercent } from "@/lib/product-format";
import type { Product } from "@/lib/types";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { SpecialOfferCard } from "@/components/home/special-offer-card";
import bannerImage from "@/asset/special_pro_banner_img_2.jpg";
import { cn } from "cn";

/** The homepage shows at most this many discounted products. */
const OFFER_LIMIT = 6;

/**
 * Only actively discounted products qualify: the public listing already
 * returns available products, and the discount must be a real one
 * (below the regular price) — expired/invalid discounts are dropped by
 * `discountPercent`. Sorted by the biggest saving first, then newest.
 */
const selectOffers = (products: Product[]): Product[] =>
  products
    .filter(
      (product) => product.isAvailable && discountPercent(product) !== null,
    )
    .sort((a, b) => {
      const byDiscount =
        (discountPercent(b) ?? 0) - (discountPercent(a) ?? 0);
      if (byDiscount !== 0) return byDiscount;
      // ISO dates sort chronologically as strings; guard against any
      // malformed value so the comparator never returns NaN.
      return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
    })
    .slice(0, OFFER_LIMIT);

/** Loading placeholder that mirrors the real grid so nothing jumps. */
function SpecialOffersSkeleton() {
  return (
    <div
      className="grid grid-cols-2 gap-4 lg:grid-cols-3"
      aria-hidden="true"
    >
      {Array.from({ length: OFFER_LIMIT }).map((_, index) => (
        <div
          key={index}
          className="flex h-full flex-col rounded-2xl border border-border bg-card p-3"
        >
          <div className="flex items-start justify-between gap-2">
            <Skeleton className="h-5 w-12 rounded-full bg-muted" />
            <Skeleton className="h-5 w-12 rounded-full bg-muted" />
          </div>
          <Skeleton className="mt-3 h-32 w-full rounded-xl bg-muted sm:h-36" />
          <Skeleton className="mt-3 h-5 w-24 bg-muted" />
          <Skeleton className="mt-2 h-4 w-4/5 bg-muted" />
          <Skeleton className="mt-2 h-3.5 w-28 bg-muted" />
          <Skeleton className="mt-2 h-3.5 w-24 bg-muted" />
        </div>
      ))}
    </div>
  );
}

/**
 * Homepage "Special Offers" section: a promotional banner on the left and
 * up to six real discounted products from `GET /api/v1/products` on the
 * right, in a responsive grid (2 columns on mobile, 3 on desktop).
 */
export function SpecialOffers() {
  const reduceMotion = useReducedMotion() ?? false;
  const t = useTranslations("home");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const list = await fetchProducts();
        if (cancelled) return;
        setProducts(selectOffers(list));
      } catch (caught) {
        if (cancelled) return;
        setProducts([]);
        setError(
          caught instanceof Error && caught.message
            ? caught.message
            : t("specialOffers.loadFallback"),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Biggest saving in the current batch, advertised on the banner.
  const maxDiscount = products.reduce(
    (max, product) => Math.max(max, discountPercent(product) ?? 0),
    0,
  );

  return (
    <motion.section
      aria-label={t("specialOffers.sectionLabel")}
      initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduceMotion ? 0 : 0.5, ease: "easeOut" }}
      className="mx-auto w-full max-w-[1200px] px-4 pt-14"
    >
      {/* Heading + View All link. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-2 text-xl font-bold text-foreground sm:text-3xl">
          {t("specialOffers.headingLead")}{" "}
          <span className="text-primary">
            {t("specialOffers.headingAccent")}
          </span>
          <Tag
            aria-hidden="true"
            className="size-4 shrink-0 fill-orange-500 text-orange-500 sm:size-5"
          />
        </h2>
        <Link
          href="/shop"
          className={buttonVariants({ variant: "outline" })}
        >
          {t("common.viewAll")}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        {maxDiscount > 0
          ? t("specialOffers.subtitleWithDiscount", { discount: maxDiscount })
          : t("specialOffers.subtitleFallback")}
      </p>

      <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        {/* Left: promotional banner — reference copy on top of the
            artwork, with the Shop Now button directly below it. */}
        <div className="relative min-h-80 overflow-hidden rounded-2xl border border-border bg-muted aspect-[4/5] md:aspect-auto">
          <Image
            src={bannerImage}
            alt={t("specialOffers.bannerAlt")}
            fill
            sizes="(min-width: 1024px) 272px, (min-width: 768px) 240px, 100vw"
            className="object-cover object-bottom"
          />

          {/* Headline written directly on the artwork — no card. */}
          <div className="absolute inset-x-0 top-0 px-5 pt-5 pb-16">
            <p className="text-xs font-bold text-destructive [text-shadow:0_1px_2px_rgba(255,255,255,0.5)] sm:text-sm">
              {t("specialOffers.bannerKicker")}
            </p>
            <p className="mt-4 text-3xl leading-none font-extrabold tracking-tight text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] sm:text-4xl">
              {t("specialOffers.bannerLine1")}
              <br />
              {t("specialOffers.bannerLine2")}
            </p>
            <p className="mt-4 text-base leading-tight font-bold text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.45)] sm:text-lg">
              {t("specialOffers.bannerStoreLine1")}
              <br />
              {t("specialOffers.bannerStoreLine2")}
            </p>

            {/* Shop Now sits right below the content, as in the reference. */}
            <Link
              href="/shop"
              className={cn(
                buttonVariants({ variant: "default" }),
                "mt-10 h-10 w-full gap-2 px-5 text-sm font-semibold shadow-lg",
              )}
            >
              {t("common.shopNow")}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>

        {/* Right: discounted products. */}
        <div className="min-w-0">
          {loading ? (
            <SpecialOffersSkeleton />
          ) : error ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/50 px-6 py-12 text-center">
              <AlertTriangle
                aria-hidden="true"
                className="size-8 text-muted-foreground"
              />
              <div>
                <p className="font-semibold text-foreground">{error}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("common.retryHint")}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setReloadKey((key) => key + 1)}
                className="mt-1 gap-2 rounded-full"
              >
                {t("common.retry")}
              </Button>
            </div>
          ) : products.length === 0 ? (
            <Empty className="h-full border border-dashed bg-muted/40 py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Package aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle className="text-base">
                  {t("specialOffers.emptyTitle")}
                </EmptyTitle>
                <EmptyDescription>
                  {t("specialOffers.emptyDescription")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {products.map((product) => (
                <SpecialOfferCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
