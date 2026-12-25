"use client";

import { Check, Globe } from "lucide-react";
import { useTranslations } from "next-intl";

import { useLanguage } from "@/contexts/language-context";
import { LOCALE_LABELS, locales } from "@/lib/i18n/config";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Globe + current language in the main header. Opens a menu with the
 * available languages (English / বাংলা); picking one switches the whole
 * UI in place — no page reload — and persists the choice.
 */
export function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage();
  const t = useTranslations("nav");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("languageSwitcher.label")}
        className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-sm font-medium transition-colors outline-none hover:bg-muted"
      >
        <Globe aria-hidden="true" className="size-4 text-muted-foreground" />
        <span className="hidden sm:inline">{LOCALE_LABELS[locale]}</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-36">
        {locales.map((option) => (
          <DropdownMenuItem
            key={option}
            onClick={() => setLocale(option)}
            className="gap-2"
          >
            {LOCALE_LABELS[option]}
            {option === locale ? (
              <Check
                aria-hidden="true"
                className="ml-auto size-4 text-primary"
              />
            ) : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
