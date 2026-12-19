/**
 * Checkout preview pricing.
 *
 * These rules MUST stay in sync with `src/modules/orders/orders.service.ts`
 * in the Express server. The server copies are authoritative: every order
 * and every Stripe amount is calculated there from MongoDB product prices.
 * This module only lets the checkout page show the same numbers while the
 * customer is still filling in the form - the browser is never trusted
 * with the payable amount.
 */

/** Flat delivery fee in USD. */
export const DELIVERY_CHARGE = 5;
/** Orders whose goods total reaches this value get free delivery. */
export const FREE_DELIVERY_THRESHOLD = 50;

export interface CheckoutTotals {
  /** Sum of regular prices before discounts. */
  subtotal: number;
  /** Sum of reductions granted by product discount prices. */
  discount: number;
  deliveryCharge: number;
  /** subtotal - discount + deliveryCharge. */
  total: number;
}

export interface PricedCartLine {
  price: number;
  discountPrice?: number;
  quantity: number;
}

/** Integer cents avoid floating point drift (same approach as the server). */
const toCents = (value: number): number => Math.round(value * 100);
const toDollars = (cents: number): number => cents / 100;

/** Computes the preview totals shown in the checkout order summary. */
export function computeCheckoutTotals(lines: PricedCartLine[]): CheckoutTotals {
  let subtotalCents = 0;
  let payableCents = 0;

  for (const line of lines) {
    subtotalCents += toCents(line.price) * line.quantity;
    payableCents += toCents(line.discountPrice ?? line.price) * line.quantity;
  }

  const discountCents = subtotalCents - payableCents;
  const deliveryCents =
    payableCents >= FREE_DELIVERY_THRESHOLD * 100 ? 0 : DELIVERY_CHARGE * 100;

  return {
    subtotal: toDollars(subtotalCents),
    discount: toDollars(discountCents),
    deliveryCharge: toDollars(deliveryCents),
    total: toDollars(payableCents + deliveryCents),
  };
}
