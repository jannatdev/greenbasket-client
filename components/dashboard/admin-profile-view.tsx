"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, CalendarDays, Loader2, Pencil, ShieldCheck } from "lucide-react";
import { useMessages, useTranslations } from "next-intl";

import { useAuth } from "@/contexts/auth-context";
import { ROLE_LABELS } from "@/lib/dashboard-nav";
import {
  fetchMyProfile,
  updateMyProfile,
  type UserProfile,
} from "@/lib/api/users";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";

/** Initials fallback when no profile image is set. */
const initialsOf = (name: string): string =>
  name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";

/** Date cell, e.g. "18 Dec 2026". */
const formatDate = (value: string | null): string =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

interface ProfileFormValues {
  name: string;
  email: string;
  phone: string;
  image: string;
}

type FieldErrors = Partial<Record<keyof ProfileFormValues, string>>;

/** Message keys of `profile.validation.*` returned by `validate`. */
type ValidationKey =
  | "nameRequired"
  | "nameTooShort"
  | "nameTooLong"
  | "emailInvalid"
  | "phoneInvalid"
  | "imageInvalidUrl"
  | "imageTooLong";

/** Client-side validation mirroring the rules of PATCH /api/v1/users/me. */
const validate = (
  values: ProfileFormValues,
  t: (key: `validation.${ValidationKey}`) => string,
): FieldErrors => {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  const email = values.email.trim().toLowerCase();
  const phone = values.phone.trim();
  const image = values.image.trim();

  if (!name) {
    errors.name = t("validation.nameRequired");
  } else if (name.length < 2) {
    errors.name = t("validation.nameTooShort");
  } else if (name.length > 120) {
    errors.name = t("validation.nameTooLong");
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = t("validation.emailInvalid");
  }

  if (phone && !/^[+\d][\d\s()-]{6,24}$/.test(phone)) {
    errors.phone = t("validation.phoneInvalid");
  }

  if (image && !/^https?:\/\/\S+$/i.test(image)) {
    errors.image = t("validation.imageInvalidUrl");
  } else if (image.length > 500) {
    errors.image = t("validation.imageTooLong");
  }

  return errors;
};

/** Read-only detail row used by both cards. */
function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-medium break-all">{value}</span>
    </div>
  );
}

/**
 * Admin Profile — loads the signed-in administrator from
 * `GET /api/v1/users/me` and saves edits through `PATCH /api/v1/users/me`.
 * Role and account permissions are read-only by design: the backend
 * rejects any attempt to change them from the profile endpoint.
 */
export function AdminProfileView() {
  const { refreshSession } = useAuth();
  const t = useTranslations("profile");
  // Role display names live in the shared `dashboard` namespace (roles.*).
  const messages = useMessages();
  const roleLabel = (role: string) =>
    (messages.dashboard.roles as Record<string, string>)[role] ?? role;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Bumped by the retry button to re-run the fetch below. */
  const [refreshKey, setRefreshKey] = useState(0);

  // Edit dialog state.
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<ProfileFormValues>({
    name: "",
    email: "",
    phone: "",
    image: "",
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await fetchMyProfile();
        if (cancelled) return;
        setProfile(data);
        setError(null);
      } catch (caught) {
        if (cancelled) return;
        setProfile(null);
        setError(
          caught instanceof Error
            ? caught.message
            : t("admin.loadErrorFallback"),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((key) => key + 1);
  };

  const openEditDialog = () => {
    if (!profile) return;
    setValues({
      name: profile.name,
      email: profile.email,
      phone: profile.phone ?? "",
      image: profile.image ?? "",
    });
    setFieldErrors({});
    setDialogError(null);
    setOpen(true);
  };

  const setField = (field: keyof ProfileFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const submit = async () => {
    if (saving) return;
    const errors = validate(values, t);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    setDialogError(null);
    try {
      const updated = await updateMyProfile({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim() || null,
        image: values.image.trim() || null,
      });
      setProfile(updated);
      setOpen(false);
      // Keep the Better Auth session in sync with the saved profile.
      await refreshSession();
      toast.add({
        type: "success",
        title: t("toast.updatedTitle"),
        description: t("toast.updatedDescription"),
      });
    } catch (caught) {
      const message =
        caught instanceof Error
          ? caught.message
          : t("admin.updateErrorFallback");
      setDialogError(message);
      toast.add({
        type: "error",
        title: t("toast.updateFailedTitle"),
        description: message,
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-3" aria-busy="true">
        <Card className="lg:col-span-2">
          <CardHeader>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Skeleton className="size-16 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-52 max-w-full" />
              </div>
            </div>
            <Skeleton className="h-px w-full" />
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border bg-muted/20 py-12 text-center">
        <AlertTriangle aria-hidden="true" className="size-8 text-destructive" />
        <div className="grid gap-1">
          <p className="font-medium">{t("admin.loadErrorTitle")}</p>
          <p className="max-w-md text-sm text-muted-foreground">
            {error ?? t("admin.loadErrorFallback")}
          </p>
        </div>
        <button
          type="button"
          onClick={retry}
          className={buttonVariants({ variant: "outline" })}
        >
          {t("admin.tryAgain")}
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>{t("admin.detailsTitle")}</CardTitle>
          <CardDescription>
            {t("admin.detailsDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="size-16">
              {profile.image ? <AvatarImage src={profile.image} alt="" /> : null}
              <AvatarFallback className="bg-primary/10 text-lg font-semibold text-primary">
                {initialsOf(profile.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-semibold">{profile.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {profile.email}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge variant="secondary">
                  {roleLabel(profile.role)}
                </Badge>
                <Badge
                  variant="outline"
                  className={
                    profile.isActive
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                      : "border-destructive/30 bg-destructive/10 text-destructive"
                  }
                >
                  {profile.isActive ? t("admin.active") : t("admin.inactive")}
                </Badge>
              </div>
            </div>
            <Button type="button" onClick={openEditDialog} className="gap-1.5">
              <Pencil aria-hidden="true" className="size-4" />
              {t("admin.editProfile")}
            </Button>
          </div>

          <div className="divide-y">
            <DetailRow label={t("account.fullName")} value={profile.name} />
            <DetailRow label={t("account.email")} value={profile.email} />
            <DetailRow
              label={t("account.phone")}
              value={profile.phone ?? "—"}
            />
            <DetailRow
              label={t("admin.profileImage")}
              value={
                profile.image ? t("admin.imageSet") : t("admin.imageNotSet")
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="size-4.5 text-primary" />
            {t("admin.infoTitle")}
          </CardTitle>
          <CardDescription>{t("admin.infoDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <DetailRow label={t("account.role")} value={roleLabel(profile.role)} />
          <DetailRow
            label={t("admin.accountStatus")}
            value={
              profile.isActive ? t("admin.active") : t("admin.inactive")
            }
          />
          <DetailRow
            label={t("admin.registered")}
            value={
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                {formatDate(profile.createdAt)}
              </span>
            }
          />
          <DetailRow
            label={t("admin.lastUpdated")}
            value={formatDate(profile.updatedAt)}
          />
        </CardContent>
      </Card>

      {/* Edit profile dialog — role/permissions are intentionally absent. */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("adminDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("adminDialog.description")}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">{t("account.fullName")}</Label>
              <Input
                id="edit-name"
                value={values.name}
                onChange={(event) => setField("name", event.target.value)}
                placeholder={t("account.fullNamePlaceholder")}
                autoComplete="name"
                aria-invalid={fieldErrors.name ? true : undefined}
              />
              {fieldErrors.name ? (
                <p className="text-xs text-destructive">{fieldErrors.name}</p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-email">{t("account.email")}</Label>
              <Input
                id="edit-email"
                type="email"
                value={values.email}
                onChange={(event) => setField("email", event.target.value)}
                placeholder={t("account.emailPlaceholder")}
                autoComplete="email"
                aria-invalid={fieldErrors.email ? true : undefined}
              />
              {fieldErrors.email ? (
                <p className="text-xs text-destructive">{fieldErrors.email}</p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-phone">{t("account.phone")}</Label>
              <Input
                id="edit-phone"
                type="tel"
                value={values.phone}
                onChange={(event) => setField("phone", event.target.value)}
                placeholder={t("account.phonePlaceholder")}
                autoComplete="tel"
                aria-invalid={fieldErrors.phone ? true : undefined}
              />
              {fieldErrors.phone ? (
                <p className="text-xs text-destructive">{fieldErrors.phone}</p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-image">{t("admin.profileImageUrl")}</Label>
              <div className="flex items-center gap-3">
                <Avatar className="size-10 shrink-0">
                  {values.image && /^https?:\/\//i.test(values.image.trim()) ? (
                    <AvatarImage src={values.image.trim()} alt="" />
                  ) : null}
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {initialsOf(values.name || profile.name)}
                  </AvatarFallback>
                </Avatar>
                <Input
                  id="edit-image"
                  value={values.image}
                  onChange={(event) => setField("image", event.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  aria-invalid={fieldErrors.image ? true : undefined}
                />
              </div>
              {fieldErrors.image ? (
                <p className="text-xs text-destructive">{fieldErrors.image}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t("admin.imageHint")}
                </p>
              )}
            </div>

            {dialogError ? (
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {dialogError}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              {t("account.cancel")}
            </Button>
            <Button
              type="button"
              onClick={() => void submit()}
              disabled={saving}
              className="gap-1.5"
            >
              {saving ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : null}
              {saving ? t("admin.saving") : t("account.saveChanges")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
