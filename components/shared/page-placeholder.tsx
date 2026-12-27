"use client";

import Link from "next/link";
import { Leaf } from "lucide-react";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";

interface PagePlaceholderProps {
  title: string;
  description: string;
}

/**
 * Minimal holding page for routes that are part of the GreenBasket
 * requirements but not implemented yet (e.g. auth, shop, dashboards).
 */
export function PagePlaceholder({ title, description }: PagePlaceholderProps) {
  const t = useTranslations("profile");

  return (
    <section className="mx-auto flex w-full max-w-300 flex-col items-center gap-4 px-4 py-24 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Leaf aria-hidden="true" className="size-6" />
      </span>
      <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
        {title}
      </h1>
      <p className="max-w-md text-sm text-muted-foreground md:text-base">
        {description}
      </p>
      <Link href="/" className={buttonVariants({ size: "lg" })}>
        {t("placeholder.backToHome")}
      </Link>
    </section>
  );
}
