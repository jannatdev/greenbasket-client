import type { ReactNode } from "react";

/**
 * Shared shell for the payment result pages
 * (/payment/success, /payment/fail, /payment/cancel): centred content
 * that matches the storefront theme with or without the navbar.
 */
export default function PaymentLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="flex w-full max-w-lg flex-col items-center gap-4">
        {children}
      </div>
    </main>
  );
}
