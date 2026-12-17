import { dashboardRoot } from "@/lib/dashboard-nav";
import type { AuthUser, NavLink } from "@/lib/types";

/**
 * Navigation items allowed by the GreenBasket requirements.
 * Before login: Home, Shop, Login, Register.
 * After login: Home, Shop, role-based Dashboard.
 */
export function getNavLinks(user: AuthUser | null): NavLink[] {
  const base: NavLink[] = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
  ];

  if (user) {
    return [...base, { label: "Dashboard", href: dashboardRoot(user.role) }];
  }

  return [
    ...base,
    { label: "Login", href: "/login" },
    { label: "Register", href: "/register" },
  ];
}

/**
 * Links for the top utility bar. Authentication links live only in the
 * main (green) navbar, so they are excluded here.
 */
export function getUtilityLinks(user: AuthUser | null): NavLink[] {
  return getNavLinks(user).filter(
    (link) => link.href !== "/login" && link.href !== "/register"
  );
}
