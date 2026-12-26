"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ChevronDown,
  Heart,
  LogOut,
  Search,
  ShoppingBasket,
  ShoppingCart,
  User,
} from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { useCart } from "@/contexts/cart-context";
import { useWishlist } from "@/contexts/wishlist-context";
import { dashboardProfile } from "@/lib/dashboard-nav";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";

function ProfileDropdown() {
  const { user, signOut } = useAuth();
  const t = useTranslations("nav");
  // Role display names live in the shared `dashboard` namespace (roles.*).
  const td = useTranslations("dashboard");
  if (!user) return null;

  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <DropdownMenu>
      <span className="flex items-center gap-1 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-muted">
        {/* The profile button navigates straight to the role's dashboard
            profile page; only the chevron opens the dropdown menu. */}
        <Link
          href={dashboardProfile(user.role)}
          aria-label={t("profile.profile")}
          className="flex items-center gap-2 outline-none"
        >
          <Avatar size="sm">
            {user.image ? (
              <AvatarImage src={user.image} alt={user.name} />
            ) : null}
            <AvatarFallback className="bg-primary/10 font-semibold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>

          <span className="hidden max-w-28 truncate text-sm font-medium md:inline">
            {user.name}
          </span>
        </Link>

        <DropdownMenuTrigger
          aria-label={t("profile.menuLabel")}
          className="flex size-6 items-center justify-center rounded-md transition-colors outline-none hover:bg-muted"
        >
          <ChevronDown
            aria-hidden="true"
            className="size-3.5 text-muted-foreground"
          />
        </DropdownMenuTrigger>
      </span>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-foreground">
            {user.name}
            <span className="block font-normal capitalize text-muted-foreground">
              {td(`roles.${user.role}`)}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem
            render={<Link href={dashboardProfile(user.role)} />}
            className="gap-2"
          >
            <User aria-hidden="true" />
            {t("profile.profile")}
          </DropdownMenuItem>

          <DropdownMenuItem
            variant="destructive"
            onClick={signOut}
            className="gap-2"
          >
            <LogOut aria-hidden="true" />
            {t("profile.signOut")}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CartButton() {
  const { count } = useCart();
  const t = useTranslations("nav");

  return (
    <Link
      href="/cart"
      aria-label={t("cart.label", { count })}
      className="relative flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-muted"
    >
      <ShoppingCart aria-hidden="true" className="size-5" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}

/** Heart shortcut to `/wishlist` with the live saved-product count. */
function WishlistButton() {
  const { count } = useWishlist();
  const t = useTranslations("nav");

  return (
    <Link
      href="/wishlist"
      aria-label={t("wishlist.label", { count })}
      className="relative flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-muted"
    >
      <Heart aria-hidden="true" className="size-5" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-semibold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}

/** Level 2: logo, product search bar and action icons. */
export function MainHeader() {
  const router = useRouter();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const t = useTranslations("nav");

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
  };

  return (
    <div className="bg-card">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4">
        <Link
          href="/"
          className="order-1 flex shrink-0 items-center gap-2.5"
          aria-label={t("homeLink")}
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShoppingBasket aria-hidden="true" className="size-5" />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-foreground">
            Green<span className="text-primary">Basket</span>
          </span>
        </Link>

        <form
          role="search"
          onSubmit={handleSearch}
          className="order-3 w-full lg:order-2 lg:w-auto lg:max-w-xl lg:flex-1"
        >
          <div className="relative">
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("search.placeholder")}
              aria-label={t("search.label")}
              className="h-11 rounded-full bg-background pr-28 pl-5 md:text-sm"
            />
            <Button
              type="submit"
              size="lg"
              className="absolute top-1/2 right-1.5 -translate-y-1/2 gap-1.5 rounded-full px-4"
            >
              <Search aria-hidden="true" />
              <span className="hidden sm:inline">{t("search.submit")}</span>
            </Button>
          </div>
        </form>

        <div className="order-2 ml-auto flex items-center gap-2 lg:order-3 lg:ml-0">
          <LanguageSwitcher />
          {user ? <ProfileDropdown /> : null}
          <WishlistButton />
          <CartButton />
        </div>
      </div>
    </div>
  );
}
