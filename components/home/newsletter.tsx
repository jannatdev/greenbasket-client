"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import newsletterBg from "@/asset/newslatter-bg-2.jpg";

/** Same loose check the auth forms use before submitting. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Homepage newsletter band: copy on the left over the fruit artwork
 * (`asset/newsletter-bg-2.jpg`), with an email field and a Subscribe
 * button. There is no newsletter endpoint yet, so the sign-up is
 * confirmed with a toast instead of a network call.
 */
export function Newsletter() {
  const t = useTranslations("home");
  const [email, setEmail] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim();

    if (!EMAIL_PATTERN.test(value)) {
      toast.add({
        type: "error",
        title: t("newsletter.invalidEmail.title"),
        description: t("newsletter.invalidEmail.description"),
      });
      return;
    }

    toast.add({
      type: "success",
      title: t("newsletter.success.title"),
      description: t("newsletter.success.description", { email: value }),
    });
    setEmail("");
  };

  return (
    <section
      aria-label={t("newsletter.sectionLabel")}
      className="mx-auto w-full max-w-[1200px] px-4 pt-14"
    >
      <div className="relative overflow-hidden rounded-2xl bg-primary">
        {/* Promotional artwork behind the copy. */}
        <Image
          src={newsletterBg}
          alt=""
          fill
          sizes="(min-width: 1200px) 1136px, 100vw"
          className="object-cover object-center"
        />
        {/* Scrim keeps the white copy readable over the artwork. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-primary/95 via-primary/75 to-primary/40 lg:via-primary/55 lg:to-transparent"
        />

        <div className="relative z-10 max-w-xl px-6 py-10 sm:px-10 sm:py-12 lg:py-14">
          <h2 className="text-2xl leading-tight font-bold text-white uppercase sm:text-3xl lg:text-4xl">
            {t("newsletter.headingLead")}{" "}
            <span className="text-secondary">
              {t("newsletter.headingAccent")}
            </span>
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/90 sm:text-base">
            {t("newsletter.description")}
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-8 flex w-full max-w-md items-center gap-2 rounded-full border border-white/70 bg-black/10 p-1.5 pl-5"
          >
            <Input
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("newsletter.emailPlaceholder")}
              aria-label={t("newsletter.emailLabel")}
              className="h-9 min-w-0 flex-1 rounded-full border-0 bg-transparent px-0 text-sm text-white shadow-none outline-none placeholder:text-white/70 focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent md:text-sm"
            />
            <Button
              type="submit"
              className="h-9 shrink-0 rounded-full bg-white px-6 text-sm font-semibold text-primary shadow-none hover:bg-white/90"
            >
              {t("newsletter.submit")}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
