import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { Toaster } from "@/components/ui/toast";
import AIAssistant from "@/components/ai/aiAssistance";
import { AuthProvider } from "@/contexts/auth-context";
import { CartProvider } from "@/contexts/cart-context";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Auth + cart state is app-wide: the checkout flow, the payment
            result pages and the navbar must all read the same cart. */}
        <AuthProvider>
          <CartProvider>
            <main className="flex-1">{children}</main>
            {/* Floating AI grocery assistant — mounted once for the whole
                site (it hides itself on the login/register pages), inside
                the providers so product cards can use the shared cart.
                It reads `usePathname`, so it streams in behind Suspense
                (same pattern as navbar.tsx) and keeps routes prerenderable. */}
            <Suspense fallback={null}>
              <AIAssistant />
            </Suspense>
          </CartProvider>
        </AuthProvider>
        <Toaster />
      </body>
    </html>
  );
}
