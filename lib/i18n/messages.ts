import type { Locale } from "@/lib/i18n/config";

import bnAdmin from "@/messages/bn/admin.json";
import bnAi from "@/messages/bn/ai.json";
import bnAuth from "@/messages/bn/auth.json";
import bnCommon from "@/messages/bn/common.json";
import bnCustomer from "@/messages/bn/customer.json";
import bnDashboard from "@/messages/bn/dashboard.json";
import bnErrors from "@/messages/bn/errors.json";
import bnHome from "@/messages/bn/home.json";
import bnManager from "@/messages/bn/manager.json";
import bnNav from "@/messages/bn/nav.json";
import bnOrders from "@/messages/bn/orders.json";
import bnPayment from "@/messages/bn/payment.json";
import bnProfile from "@/messages/bn/profile.json";
import bnShop from "@/messages/bn/shop.json";
import enAdmin from "@/messages/en/admin.json";
import enAi from "@/messages/en/ai.json";
import enAuth from "@/messages/en/auth.json";
import enCommon from "@/messages/en/common.json";
import enCustomer from "@/messages/en/customer.json";
import enDashboard from "@/messages/en/dashboard.json";
import enErrors from "@/messages/en/errors.json";
import enHome from "@/messages/en/home.json";
import enManager from "@/messages/en/manager.json";
import enNav from "@/messages/en/nav.json";
import enOrders from "@/messages/en/orders.json";
import enPayment from "@/messages/en/payment.json";
import enProfile from "@/messages/en/profile.json";
import enShop from "@/messages/en/shop.json";

/**
 * The full message tree: one top-level key (namespace) per JSON file pair
 * under `messages/en/` and `messages/bn/`.
 *
 * Typing the English files here makes `Record<Locale, Messages>` enforce
 * parity: every `messages/bn/*.json` must contain at least the keys of its
 * English counterpart, so a missing Bangla translation is a compile error.
 * `useTranslations("<ns>")` is typed against this shape too (see the
 * `AppConfig` augmentation at the bottom of this file).
 */
export type Messages = {
  admin: typeof enAdmin;
  ai: typeof enAi;
  auth: typeof enAuth;
  common: typeof enCommon;
  customer: typeof enCustomer;
  dashboard: typeof enDashboard;
  errors: typeof enErrors;
  home: typeof enHome;
  manager: typeof enManager;
  nav: typeof enNav;
  orders: typeof enOrders;
  payment: typeof enPayment;
  profile: typeof enProfile;
  shop: typeof enShop;
};

/** All messages, keyed by locale. Passed to `NextIntlClientProvider`. */
export const messages: Record<Locale, Messages> = {
  en: {
    admin: enAdmin,
    ai: enAi,
    auth: enAuth,
    common: enCommon,
    customer: enCustomer,
    dashboard: enDashboard,
    errors: enErrors,
    home: enHome,
    manager: enManager,
    nav: enNav,
    orders: enOrders,
    payment: enPayment,
    profile: enProfile,
    shop: enShop,
  },
  bn: {
    admin: bnAdmin,
    ai: bnAi,
    auth: bnAuth,
    common: bnCommon,
    customer: bnCustomer,
    dashboard: bnDashboard,
    errors: bnErrors,
    home: bnHome,
    manager: bnManager,
    nav: bnNav,
    orders: bnOrders,
    payment: bnPayment,
    profile: bnProfile,
    shop: bnShop,
  },
};

declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
