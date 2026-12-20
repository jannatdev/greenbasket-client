"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  ExternalLink,
  ImagePlus,
  Loader2,
  MapPin,
  Package,
  Save,
  Store,
  X,
} from "lucide-react";

import { fetchProducts } from "@/lib/api/products";
import { fetchMyStore, updateMyStore } from "@/lib/api/stores";
import type { Store as StoreDoc } from "@/lib/types";
import { useAuth } from "@/contexts/auth-context";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { Textarea } from "@/components/ui/textarea";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** Kept in sync with the limit enforced by POST /api/v1/upload/profile. */
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

/** Upload endpoint — the API key lives server-side (ImgBB or local). */
const UPLOAD_URL = `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/api/v1/upload/profile`;

/** Date cell, e.g. "18 Dec 2026". */
const formatDate = (value: string | Date): string =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export default function ManagerStorePage() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [store, setStore] = useState<StoreDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [storeName, setStoreName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [image, setImage] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productCount, setProductCount] = useState<number | null>(null);

  // Load the manager's store (created on first visit by the API).
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const next = await fetchMyStore();
        if (cancelled) return;
        setStore(next);
        setStoreName(next.storeName ?? "");
        setDescription(next.description ?? "");
        setAddress(next.address ?? "");
        setPhone(next.phone ?? "");
        setIsActive(next.isActive !== false);
        setImage(next.image ?? null);
        setLoadError(null);
      } catch (loadError) {
        if (!cancelled) {
          setLoadError(
            loadError instanceof Error
              ? loadError.message
              : "Your store could not be loaded.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Product count for the summary card (manager-scoped listing).
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const products = await fetchProducts({ mine: true });
        if (!cancelled) setProductCount(products.length);
      } catch {
        // Non-critical: the card simply keeps showing "—".
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Revoke the blob preview URL on unmount.
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const handleRetry = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  const handleRemoveImage = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setImage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  /** Validates the file, uploads it, then persists the URL on the store. */
  const handleImageSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.add({
        type: "error",
        title: "Unsupported file type",
        description: "Please choose a JPG, PNG or WEBP image.",
      });
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.add({
        type: "error",
        title: "Image too large",
        description: "Please choose an image smaller than 2 MB.",
      });
      return;
    }

    const preview = URL.createObjectURL(file);
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = preview;
    setImage(preview);
    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(UPLOAD_URL, {
        method: "POST",
        body: formData,
        // Never let a hung upload keep the UI stuck.
        signal: AbortSignal.timeout(30_000),
      });
      const payload = (await response.json().catch(() => null)) as {
        url?: string;
        message?: string;
      } | null;

      if (!response.ok || !payload?.url) {
        throw new Error(payload?.message ?? "The image could not be uploaded.");
      }

      // Persist immediately so the image survives a refresh even if the
      // manager forgets to press Save.
      const saved = await updateMyStore({ image: payload.url });
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      setImage(saved.image ?? payload.url);
      setStore(saved);
      toast.add({
        type: "success",
        title: "Store image updated",
        description: "Your new image is live on the public shop page.",
      });
    } catch (error) {
      handleRemoveImage();
      toast.add({
        type: "error",
        title: "Image upload failed",
        description:
          error instanceof Error &&
          (error.name === "TimeoutError" || error.name === "AbortError")
            ? "The upload timed out. Please try again."
            : error instanceof Error
              ? error.message
              : "Please try again.",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  /** Saves the store profile fields (server-side validation applies). */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || uploadingImage) return;

    if (storeName.trim().length < 2) {
      toast.add({
        type: "error",
        title: "Store name required",
        description: "Please enter at least 2 characters for the store name.",
      });
      return;
    }

    setSaving(true);
    try {
      // Persist an image change: a new URL, or "" when the manager
      // removed the current one (nothing is sent when it is unchanged).
      const nextImage = image ?? "";
      const imageChanged =
        !nextImage.startsWith("blob:") && nextImage !== (store?.image ?? "");

      const saved = await updateMyStore({
        storeName: storeName.trim(),
        description: description.trim(),
        address: address.trim(),
        phone: phone.trim(),
        isActive,
        ...(imageChanged ? { image: nextImage } : {}),
      });
      setStore(saved);
      setStoreName(saved.storeName ?? storeName);
      setImage(saved.image || null);
      toast.add({
        type: "success",
        title: "Store saved",
        description: "Your store profile has been updated.",
      });
    } catch (saveError) {
      toast.add({
        type: "error",
        title: "Could not save store",
        description:
          saveError instanceof Error ? saveError.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const shopHref = store?.slug ? `/shop?store=${encodeURIComponent(store.slug)}` : "/shop";

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="My Store" description="Store profile, contact details and availability." />
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-56" />
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-9 w-full" />
              ))}
            </CardContent>
          </Card>
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (loadError || !store) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="My Store" description="Store profile, contact details and availability." />
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="font-medium">Could not load your store</p>
            <p className="text-sm text-muted-foreground">{loadError ?? "Please try again."}</p>
            <Button variant="outline" onClick={handleRetry}>
              Try again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Store"
        description="Store profile, contact details and availability."
        actions={
          <Button
            type="submit"
            form="store-form"
            disabled={saving || uploadingImage}
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {saving ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <Save aria-hidden="true" className="size-4" />
            )}
            {saving ? "Saving…" : "Save changes"}
          </Button>
        }
      />

      <form id="store-form" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Store details</CardTitle>
              <CardDescription>
                Shown to customers on your store page and products.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="store-name">Store name</Label>
                <Input
                  id="store-name"
                  name="storeName"
                  placeholder="Your store name"
                  value={storeName}
                  onChange={(event) => setStoreName(event.target.value)}
                />
              </div>
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="store-description">Description</Label>
                <Textarea
                  id="store-description"
                  name="description"
                  rows={3}
                  placeholder="What makes your store special?"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="store-address">Address</Label>
                <Input
                  id="store-address"
                  name="address"
                  placeholder="Street, area, city"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="store-manager">Assigned manager</Label>
                <Input
                  id="store-manager"
                  value={user?.name ?? "—"}
                  readOnly
                  disabled
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="store-phone">Contact number</Label>
                <Input
                  id="store-phone"
                  name="phone"
                  type="tel"
                  placeholder="+880 1XXX-XXXXXX"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border p-3 sm:col-span-2">
                <div className="grid gap-0.5">
                  <Label htmlFor="store-active">Store open for orders</Label>
                  <p className="text-xs text-muted-foreground">
                    Close the store to pause new orders without hiding products.
                  </p>
                </div>
                <Switch
                  id="store-active"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Store image</CardTitle>
                <CardDescription>
                  Banner shown on your store page. JPG, PNG or WEBP, up to 2 MB.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <input
                  ref={fileInputRef}
                  id="store-image"
                  type="file"
                  accept={ALLOWED_IMAGE_TYPES.join(",")}
                  className="sr-only"
                  onChange={handleImageSelect}
                  disabled={uploadingImage}
                />

                {image ? (
                  <div className="relative mx-auto w-full overflow-hidden rounded-xl border">
                    {/* eslint-disable-next-line @next/next/no-img-element -- uploaded store banner */}
                    <img
                      src={image}
                      alt="Store image preview"
                      className="aspect-video w-full object-cover"
                    />
                    {uploadingImage && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center bg-background/70"
                      >
                        <Loader2 className="size-5 animate-spin text-primary" />
                      </span>
                    )}
                    {!uploadingImage && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        aria-label="Remove store image"
                        className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground ring-1 ring-background"
                      >
                        <X aria-hidden="true" className="size-3" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-muted/30 px-4 py-8 text-center">
                    <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <ImagePlus aria-hidden="true" className="size-5" />
                    </span>
                    <div className="text-sm">
                      <p className="font-medium">Upload a store image</p>
                      <p className="text-xs text-muted-foreground">
                        or use the button below
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose file
                    </Button>
                  </div>
                )}

                {image && !uploadingImage ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Replace image
                  </Button>
                ) : null}

                {uploadingImage && (
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    Uploading image…
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Store aria-hidden="true" className="size-4.5 text-primary" />
                  Store summary
                </CardTitle>
                <CardDescription>Key figures for your store.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Status</span>
                  {store.isActive ? (
                    <Badge variant="secondary">Open</Badge>
                  ) : (
                    <Badge variant="outline">Paused</Badge>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Store ID</span>
                  <span className="font-medium tabular-nums">
                    {String(store._id).slice(-8).toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Products</span>
                  <span className="font-medium tabular-nums">
                    {productCount === null ? "—" : productCount}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Joined</span>
                  <span className="font-medium">
                    {store.createdAt ? formatDate(store.createdAt) : "—"}
                  </span>
                </div>
                <Link
                  href={shopHref}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ variant: "outline", className: "gap-2" })}
                >
                  <ExternalLink aria-hidden="true" className="size-4" />
                  View public shop
                </Link>
                <p className="flex items-start gap-2 border-t pt-3 text-xs text-muted-foreground">
                  <MapPin
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0"
                  />
                  {store.address
                    ? store.address
                    : "Customers see this store when browsing the shop."}
                </p>
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Package aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  Pausing the store keeps every product listed.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
