"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { NextIntlClientProvider } from "next-intl";

import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  type Locale,
} from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";

interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

/**
 * `useLayoutEffect` on the client (so the stored locale applies before the
 * first paint after hydration), `useEffect` during SSR to avoid React's
 * "does nothing on the server" warning.
 */
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Reads the persisted locale from localStorage, falling back to the cookie. */
function readStoredLocale(): Locale | null {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // Storage can be unavailable (private mode) — fall through to the cookie.
  }
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE_NAME}=([^;]*)`),
  );
  if (match && isLocale(match[1])) return match[1];
  return null;
}

/**
 * App-wide language state.
 *
 * The server always prerenders the English shell (no locale segment in the
 * URL, so routes stay static), then this provider upgrades to the stored
 * locale right after hydration — before paint, so returning Bangla users
 * don't see a flash. Switching later is a plain state change: no reload.
 *
 * The choice persists to localStorage (primary) and a cookie (fallback),
 * and `<html lang>` is kept in sync so language-specific CSS (the Bangla
 * font stack in globals.css) follows along.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(defaultLocale);

  useIsomorphicLayoutEffect(() => {
    const stored = readStoredLocale();
    if (stored && stored !== defaultLocale) setLocaleState(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;
    } catch {
      // Persistence is best-effort — the in-memory switch still works.
    }
  };

  const value = { locale, setLocale };

  return (
    <LanguageContext.Provider value={value}>
      <NextIntlClientProvider locale={locale} messages={messages[locale]}>
        {children}
      </NextIntlClientProvider>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
