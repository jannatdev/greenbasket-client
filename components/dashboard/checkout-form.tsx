"use client";

import { useState, type FormEvent } from "react";
import { CreditCard, ShieldCheck, Truck, Wallet } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

/** Payment method chosen on the checkout page. */
export type CheckoutPaymentMethod = "cod" | "stripe";

/** Validated values handed to the checkout page when the order is placed. */
export interface CheckoutSubmission {
  customer: {
    name: string;
    phone: string;
    address: string;
    notes?: string;
  };
  paymentMethod: CheckoutPaymentMethod;
}

interface CheckoutFormProps {
  /** Runs with the validated delivery details when the order is placed. */
  onPlaceOrder: (submission: CheckoutSubmission) => void;
  /** Disables the flow while the order/session request is in flight. */
  submitting: boolean;
  /**
   * Selected payment method (owned by the page so the summary button can
   * react). Null until the customer explicitly picks one.
   */
  paymentMethod: CheckoutPaymentMethod | null;
  onPaymentMethodChange: (method: CheckoutPaymentMethod) => void;
}

const PAYMENT_OPTIONS = [
  {
    value: "cod",
    label: "Cash on Delivery",
    description: "Pay the rider in cash when your order arrives.",
    icon: Truck,
    enabled: true,
  },
  {
    value: "stripe",
    label: "Stripe",
    description: "Pay securely with card through Stripe's hosted checkout.",
    icon: ShieldCheck,
    enabled: true,
  },
  {
    value: "sslcommerz",
    label: "SSLCommerz",
    description: "Coming soon - card, mobile banking and internet banking.",
    icon: CreditCard,
    enabled: false,
  },
] as const;

type FieldName = "name" | "phone" | "address" | "notes";
type FieldErrors = Partial<Record<FieldName, string>>;

/**
 * Checkout form: delivery details plus payment method.
 *
 * Keeps the original two-card design; it now owns the field state,
 * validates every required value and hands a validated payload to the
 * page, which creates the order and starts the Stripe session. The
 * "Place order" button lives in the summary card and submits this form
 * through the HTML `form` attribute.
 */
export function CheckoutForm({
  onPlaceOrder,
  submitting,
  paymentMethod,
  onPaymentMethodChange,
}: CheckoutFormProps) {
  const { user } = useAuth();

  // The session has resolved before this form mounts, so the signed-in
  // name and contact number (if available) pre-fill as editable values.
  const [name, setName] = useState(() => user?.name ?? "");
  const [phone, setPhone] = useState(() => user?.phone ?? "");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  const clearFieldError = (field: FieldName) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    // The summary button is disabled until a method is chosen, but the
    // form can still be submitted with Enter - never create an order
    // without an explicit payment method.
    if (!paymentMethod) {
      toast.add({
        type: "error",
        title: "Choose a payment method",
        description: "Select Cash on Delivery or Stripe to continue.",
      });
      return;
    }

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();
    const trimmedNotes = notes.trim();

    const nextErrors: FieldErrors = {};
    if (!trimmedName) {
      nextErrors.name = "Receiver name is required.";
    } else if (trimmedName.length < 2) {
      nextErrors.name = "Receiver name must be at least 2 characters.";
    }
    if (!trimmedPhone) {
      nextErrors.phone = "Contact number is required.";
    } else if (!/^[+\d][\d\s()-]{6,24}$/.test(trimmedPhone)) {
      nextErrors.phone = "Enter a valid contact number.";
    }
    if (!trimmedAddress) {
      nextErrors.address = "Delivery address is required.";
    } else if (trimmedAddress.length < 5) {
      nextErrors.address = "Delivery address must be at least 5 characters.";
    }
    if (trimmedNotes.length > 300) {
      nextErrors.notes = "Delivery notes must be 300 characters or fewer.";
    }

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    onPlaceOrder({
      customer: {
        name: trimmedName,
        phone: trimmedPhone,
        address: trimmedAddress,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      },
      paymentMethod,
    });
  };

  return (
    <form
      id="checkout-form"
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
    >
      <Card>
        <CardHeader>
          <CardTitle>Delivery information</CardTitle>
          <CardDescription>
            Where should we deliver your groceries?
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2 sm:col-span-2 rounded-lg bg-accent/60 px-3 py-2 text-xs text-accent-foreground">
            Ordering as{" "}
            <span className="font-medium text-foreground">
              {user?.name ?? "Guest"}
            </span>
            {user?.email ? (
              <span className="text-muted-foreground"> · {user.email}</span>
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="checkout-name">Full name</Label>
            <Input
              id="checkout-name"
              name="name"
              placeholder="Receiver name"
              autoComplete="name"
              value={name}
              disabled={submitting}
              aria-invalid={Boolean(errors.name)}
              onChange={(event) => {
                setName(event.target.value);
                clearFieldError("name");
              }}
            />
            {errors.name ? (
              <p className="text-xs text-destructive">{errors.name}</p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="checkout-phone">Contact number</Label>
            <Input
              id="checkout-phone"
              name="phone"
              type="tel"
              placeholder="+880 1XXX-XXXXXX"
              autoComplete="tel"
              value={phone}
              disabled={submitting}
              aria-invalid={Boolean(errors.phone)}
              onChange={(event) => {
                setPhone(event.target.value);
                clearFieldError("phone");
              }}
            />
            {errors.phone ? (
              <p className="text-xs text-destructive">{errors.phone}</p>
            ) : null}
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="checkout-address">Delivery address</Label>
            <Textarea
              id="checkout-address"
              name="address"
              rows={3}
              placeholder="House, road, area, city"
              value={address}
              disabled={submitting}
              aria-invalid={Boolean(errors.address)}
              onChange={(event) => {
                setAddress(event.target.value);
                clearFieldError("address");
              }}
            />
            {errors.address ? (
              <p className="text-xs text-destructive">{errors.address}</p>
            ) : null}
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="checkout-notes">Delivery notes (optional)</Label>
            <Input
              id="checkout-notes"
              name="notes"
              placeholder="Landmark, gate code, best time to call…"
              value={notes}
              disabled={submitting}
              aria-invalid={Boolean(errors.notes)}
              onChange={(event) => {
                setNotes(event.target.value);
                clearFieldError("notes");
              }}
            />
            {errors.notes ? (
              <p className="text-xs text-destructive">{errors.notes}</p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment method</CardTitle>
          <CardDescription>Choose how you would like to pay.</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={paymentMethod ?? ""}
            onValueChange={(value) =>
              onPaymentMethodChange(value as CheckoutPaymentMethod)
            }
            className="gap-4"
          >
            {PAYMENT_OPTIONS.map((option) => (
              <div key={option.value} className="flex items-start gap-3">
                <RadioGroupItem
                  value={option.value}
                  id={`payment-${option.value}`}
                  disabled={!option.enabled || submitting}
                  className="mt-0.5"
                />
                <div className="grid gap-1">
                  <Label
                    htmlFor={`payment-${option.value}`}
                    className={`gap-2 ${!option.enabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                  >
                    <option.icon aria-hidden="true" className="size-4 text-primary" />
                    {option.label}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {option.description}
                  </p>
                </div>
              </div>
            ))}
          </RadioGroup>

          {!paymentMethod ? (
            <p className="mt-4 text-xs font-medium text-muted-foreground">
              Select one payment method to continue.
            </p>
          ) : null}

          <div className="mt-5 flex items-center gap-2 rounded-lg bg-accent/60 p-3 text-xs text-accent-foreground">
            <Wallet aria-hidden="true" className="size-4 shrink-0" />
            Payment is verified on the server before an order is confirmed.
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
