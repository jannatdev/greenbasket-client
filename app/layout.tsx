import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Hind_Siliguri } from "next/font/google";

import { Toaster } from "@/components/ui/toast";
import AIAssistant from "@/components/ai/aiAssistance";
import { AuthProvider } from "@/contexts/auth-context";
import { CartProvider } from "@/contexts/cart-context";
import { LanguageProvider } from "@/contexts/language-context";
import { WishlistProvider } from "@/contexts/wishlist-context";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Bangla face for `lang="bn"` (see `html[lang="bn"]` in globals.css). */
const hindSiliguri = Hind_Siliguri({
  variable: "--font-bangla",
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "GreenBasket — Fresh Groceries, Delivered",
  description:
    "GreenBasket is a smart grocery marketplace where you can explore stores, shop fresh groceries and get them delivered.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Language state + next-intl messages: outermost so every component
            below (navbar, pages, toasts triggered from forms) can translate.
            The server prerenders English; the provider upgrades to the stored
            locale after hydration without a page reload. */}
        <LanguageProvider>
          {/* Auth + cart state is app-wide: the checkout flow, the payment
              result pages and the navbar must all read the same cart.
              The wishlist rides along so every heart icon and the header
              badge share one server-synced source of truth. */}
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <main className="flex-1">{children}</main>
                {/* Floating AI grocery assistant — mounted once for the whole
                    site (it hides itself on the login/register pages), inside
                    the providers so product cards can use the shared cart.
                    It reads `usePathname`, so it streams in behind Suspense
                    (same pattern as navbar.tsx) and keeps routes prerenderable. */}
                <Suspense fallback={null}>
                  <AIAssistant />
                </Suspense>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
          {/* Inside LanguageProvider so toast UI (close button label, etc.)
              can use `useTranslations` like every other component. */}
          <Toaster />
        </LanguageProvider>
      </body>
    </html>
  );
}
