"use client";

import type { FormEvent } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  MapPin,
  MessagesSquare,
  Phone,
  ShoppingBasket,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";

/** Same loose check the auth forms use before submitting. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Keys of `footer.stores` in `messages/<locale>/nav.json`. */
const storeLinks = [
  { key: "delivery", href: "#" },
  { key: "privacy", href: "#" },
  { key: "terms", href: "#" },
  { key: "support", href: "#" },
  { key: "careers", href: "#" },
] as const;

/** Keys of `footer.categoryLinks` in `messages/<locale>/nav.json`. */
const categoryLinks = [
  { key: "contact", href: "#" },
  { key: "info", href: "#" },
  { key: "about", href: "#" },
  { key: "careers", href: "#" },
  { key: "stories", href: "#" },
] as const;

/** Minimal brand glyphs — lucide-react does not ship social icons. */
function FacebookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M13.5 21v-7h2.4l.4-2.8h-2.8V9.4c0-.8.2-1.4 1.4-1.4h1.5V5.5c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.1H8V14h2.5v7h3z" />
    </svg>
  );
}

function TwitterIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      {/* X (formerly Twitter) mark — path from the simple-icons "x" icon. */}
      <path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
    </svg>
  );
}

function LinkedinIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M6.9 8.5H3.7V21h3.2V8.5zM5.3 3a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM21 13.6c0-3.2-1.7-4.7-4-4.7-1.8 0-2.6 1-3.1 1.7V8.5h-3.2V21h3.2v-6.6c0-1.4.7-2.3 2-2.3s1.9.9 1.9 2.3V21H21v-7.4z" />
    </svg>
  );
}

function YoutubeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12c0 1.6.1 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.5.4 7.8.4 7.8.4s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.3-1.6.4-3.2.4-4.8s-.1-3.2-.4-4.8zM10 15.5v-7l6 3.5-6 3.5z" />
    </svg>
  );
}

function InstagramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        cx="12"
        cy="12"
        r="4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
    </svg>
  );
}

const socials = [
  { label: "Facebook", Icon: FacebookIcon },
  { label: "Twitter", Icon: TwitterIcon },
  { label: "LinkedIn", Icon: LinkedinIcon },
  { label: "YouTube", Icon: YoutubeIcon },
  { label: "Instagram", Icon: InstagramIcon },
];

/**
 * Storefront footer (added under the (root) layout, so every public page
 * gets it): brand + tagline + email sign-up + socials on the left, two
 * link columns, a contact column, and a copyright bar at the bottom.
 */
export function SiteFooter() {
  const t = useTranslations("nav");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();

    if (!EMAIL_PATTERN.test(email)) {
      toast.add({
        type: "error",
        title: t("footer.subscribeError.title"),
        description: t("footer.subscribeError.description"),
      });
      return;
    }

    toast.add({
      type: "success",
      title: t("footer.subscribeSuccess.title"),
      description: t("footer.subscribeSuccess.description", { email }),
    });
    form.reset();
  };

  return (
    <footer
      aria-label={t("footer.ariaLabel")}
      className="w-full bg-foreground text-background"
    >
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1.5fr] lg:gap-8">
        {/* Brand, tagline, sign-up and socials. */}
        <div>
          <Link
            href="/"
            className="flex items-center gap-2.5"
            aria-label={t("homeLink")}
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-secondary">
              <ShoppingBasket
                aria-hidden="true"
                className="size-5 text-secondary-foreground"
              />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-background">
              Green<span className="text-secondary">Basket</span>
            </span>
          </Link>

          <p className="mt-5 max-w-xs text-sm leading-relaxed text-background/60">
            GreenBasket brings fresh, quality groceries to your doorstep, making everyday shopping simple, convenient, and affordable.
          </p>

          {/* <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-5 flex w-full max-w-xs items-center gap-2 rounded-lg bg-background p-1.5 pl-4"
          >
            <Input
              type="email"
              name="email"
              placeholder={t("footer.emailPlaceholder")}
              aria-label={t("footer.emailLabel")}
              className="h-9 min-w-0 flex-1 rounded-md border-0 bg-transparent px-0 text-sm text-foreground shadow-none outline-none placeholder:text-muted-foreground focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent md:text-sm"
            />
            <Button
              type="submit"
              aria-label={t("footer.subscribeLabel")}
              className="size-9 shrink-0 rounded-md bg-secondary p-0 text-secondary-foreground"
            >
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </form> */}

          {/* Socials joined by short rules, as in the reference. */}
          <ul className="mt-6 flex items-center gap-3">
            {socials.map(({ label, Icon }, index) => (
              <li key={label} className="flex items-center gap-3">
                {/* {index > 0 && (
                  <span aria-hidden="true" className="h-px w-7 bg-background/20" />
                )} */}
                <a
                  href="#"
                  aria-label={label}
                  className="text-background/60 transition-colors hover:text-background"
                >
                  <Icon className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Our Stores. */}
        <nav aria-label={t("footer.storesTitle")}>
          <h2 className="text-base font-bold text-background">
            {t("footer.storesTitle")}
          </h2>
          <ul className="mt-5 space-y-3">
            {storeLinks.map((link) => (
              <li key={link.key}>
                <Link
                  href={link.href}
                  className="text-sm text-background/60 transition-colors hover:text-background"
                >
                  {t(`footer.stores.${link.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Shop Categories. */}
        <nav aria-label={t("footer.categoriesTitle")}>
          <h2 className="text-base font-bold text-background">
            {t("footer.categoriesTitle")}
          </h2>
          <ul className="mt-5 space-y-3">
            {categoryLinks.map((link) => (
              <li key={link.key}>
                <Link
                  href={link.href}
                  className="text-sm text-background/60 transition-colors hover:text-background"
                >
                  {t(`footer.categoryLinks.${link.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Contact column. */}
        <div>
          <h2 className="text-base font-bold text-background">
            {t("footer.helpTitle")}
          </h2>

          <ul className="mt-5 space-y-5">
            <li className="flex gap-3">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 size-6 shrink-0 text-secondary"
              />
              <p className="text-sm leading-6 text-background/80">
                {t("footer.addressLine1")}
                <br />
                {t("footer.addressLine2")}
              </p>
            </li>

            <li className="flex gap-3">
              <Phone
                aria-hidden="true"
                className="mt-0.5 size-6 shrink-0 text-secondary"
              />
              <div className="text-sm leading-6">
                <p className="text-background/80">{t("footer.callHours")}</p>
                <a
                  href="tel:+2589631583228"
                  className="font-bold text-secondary"
                >
                  +25896 3158 3228
                </a>
              </div>
            </li>

            <li className="flex gap-3">
              <MessagesSquare
                aria-hidden="true"
                className="mt-0.5 size-6 shrink-0 text-secondary"
              />
              <div className="text-sm leading-6">
                <p className="text-background/80">{t("footer.liveChat")}</p>
                <p className="text-background/80">{t("footer.chatExperts")}</p>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Copyright bar. */}
      <div className="border-t border-background/10">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-4 py-5 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-background/50">
            {t("footer.copyright")}
          </p>
          <p className="text-xs text-background/50">
            {t("footer.bottomTagline")}
          </p>
        </div>
      </div>
    </footer>
  );
}
