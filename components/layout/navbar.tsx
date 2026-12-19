"use client";

import { Suspense, useState } from "react";

import { BottomNav } from "@/components/layout/bottom-nav";
import { MainHeader } from "@/components/layout/main-header";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { TopBar } from "@/components/layout/top-bar";
import { Sheet } from "@/components/ui/sheet";

/**
 * GreenBasket navbar with the three required levels:
 * 1. Top utility bar
 * 2. Main header (logo, search, action icons)
 * 3. Green bottom navigation bar
 */
export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="w-full">
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <TopBar />
        <MainHeader />
        {/* BottomNav and MobileMenu read `usePathname` for the active link.
            On dynamic routes (e.g. /shop/[id]) that value is only known at
            runtime, so they stream in behind a boundary instead of blocking
            the prerendered shell. */}
        <Suspense fallback={null}>
          <BottomNav />
          <MobileMenu onNavigate={() => setMenuOpen(false)} />
        </Suspense>
      </Sheet>
    </header>
  );
}
