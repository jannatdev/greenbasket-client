"use client";

import type { ReactNode } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";

import { useAuth } from "@/contexts/auth-context";
import { ROLE_LABELS } from "@/lib/dashboard-nav";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/**
 * Profile and security cards for every role dashboard.
 * Displays the existing session only — saving is wired up in a later phase.
 */
export function ProfileView() {
  const { user } = useAuth();

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Account details</CardTitle>
          <CardDescription>
            Update your personal information and contact details.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-14">
              <AvatarFallback className="bg-primary/10 text-base font-semibold text-primary">
                {user ? initialsOf(user.name) : "GB"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              {user ? (
                <>
                  <p className="truncate font-semibold">{user.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {user.email}
                  </p>
                  <Badge variant="secondary" className="mt-1.5">
                    {ROLE_LABELS[user.role]}
                  </Badge>
                </>
              ) : (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-44" />
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="profile-name" label="Full name">
              <Input
                id="profile-name"
                name="name"
                defaultValue={user?.name}
                placeholder="Your full name"
                autoComplete="name"
              />
            </Field>
            <Field id="profile-email" label="Email address">
              <Input
                id="profile-email"
                name="email"
                type="email"
                defaultValue={user?.email}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Field>
            <Field id="profile-phone" label="Phone number">
              <Input
                id="profile-phone"
                name="phone"
                type="tel"
                placeholder="+880 1XXX-XXXXXX"
                autoComplete="tel"
              />
            </Field>
            <Field id="profile-role" label="Role" hint="Managed by the platform.">
              <Input
                id="profile-role"
                value={user ? ROLE_LABELS[user.role] : ""}
                placeholder="—"
                readOnly
                disabled
              />
            </Field>
            <div className="sm:col-span-2">
              <Field id="profile-address" label="Delivery address">
                <Textarea
                  id="profile-address"
                  name="address"
                  placeholder="House, road, area, city"
                  rows={3}
                />
              </Field>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Save changes
            </Button>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="size-4.5 text-primary" />
            Security
          </CardTitle>
          <CardDescription>Keep your account password safe.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field id="current-password" label="Current password">
            <Input
              id="current-password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </Field>
          <Field
            id="new-password"
            label="New password"
            hint="Min. 6 characters with upper and lower case letters."
          >
            <Input
              id="new-password"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
            />
          </Field>
          <Field id="confirm-password" label="Confirm new password">
            <Input
              id="confirm-password"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
            />
          </Field>
          <Button type="button" variant="outline" className="gap-2">
            <KeyRound aria-hidden="true" className="size-4" />
            Update password
          </Button>
          <p className="text-xs text-muted-foreground">
            Password changes sign you out of every other device.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
