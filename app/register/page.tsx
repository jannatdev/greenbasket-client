import type { Metadata } from "next";

import { AuthLayout } from "@/components/auth/auth-layout";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Register — GreenBasket",
  description:
    "Create your GreenBasket account to shop fresh groceries from local stores.",
};

export default function RegisterPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <AuthLayout>
      <RegisterForm googleEnabled={googleEnabled} />
    </AuthLayout>
  );
}
