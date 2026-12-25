/**
 * Locale configuration for the storefront and dashboards.
 *
 * English is the default language; Bangla is the alternate. The locale is
 * picked client-side (see `contexts/language-context.tsx`) so switching
 * never requires a full page reload and the server can keep prerendering
 * the static English shell.
 */
export const locales = ["en", "bn"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/** Display names of each locale, used by the language switcher menu. */
export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  bn: "বাংলা",
};

/** localStorage key holding the visitor's chosen language. */
export const LOCALE_STORAGE_KEY = "greenbasket-locale";

/**
 * Cookie name mirroring the localStorage choice. Written alongside
 * localStorage so the preference survives storage clearing and stays
 * available to future server-side rendering if needed.
 */
export const LOCALE_COOKIE_NAME = "gb_locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
