"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, PackagePlus, Save, X } from "lucide-react";

import { API_BASE_URL, createProduct, updateProduct } from "@/lib/api/products";
import { categories } from "@/lib/data/categories";
import type { Product } from "@/lib/types";
import { toast } from "@/components/ui/toast";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

/** Category options — slugs come from the shared category list. */
const CATEGORY_ITEMS: Record<string, string> = {
  "": "Select a category",
  ...Object.fromEntries(
    categories.map((category) => [category.slug, category.name]),
  ),
};

const UNIT_ITEMS: Record<string, string> = {
  "": "Select a unit",
  kg: "Kilogram (kg)",
  g: "Gram (g)",
  litre: "Litre (L)",
  ml: "Millilitre (ml)",
  piece: "Piece",
  dozen: "Dozen",
  pack: "Pack",
};

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** Kept in sync with the limit enforced by POST /api/v1/upload/profile. */
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

type FieldName =
  | "name"
  | "category"
  | "unit"
  | "price"
  | "discountPrice"
  | "stock";
type FieldErrors = Partial<Record<FieldName, string>>;

/** Client-side validation — mirrors the checks in products.service.ts. */
function validate(values: {
  name: string;
  category: string;
  unit: string;
  price: string;
  // discountPrice: string;
  stock: string;
}): FieldErrors {
  const errors: FieldErrors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = "Product name is required.";
  } else if (name.length < 2) {
    errors.name = "Product name must be at least 2 characters.";
  }

  if (!values.category) errors.category = "Choose a category.";
  if (!values.unit) errors.unit = "Choose a unit.";

  const price = Number(values.price);
  if (values.price.trim() === "" || !Number.isFinite(price)) {
    errors.price = "Enter a valid price.";
  } else if (price <= 0) {
    errors.price = "Price must be greater than 0.";
  }

  // const discount = values.discountPrice.trim();
  // if (discount !== "") {
  //   const discountValue = Number(discount);
  //   if (!Number.isFinite(discountValue) || discountValue <= 0) {
  //     errors.discountPrice = "Enter a valid discount price.";
  //   } else if (Number.isFinite(price) && discountValue >= price) {
  //     errors.discountPrice = "Discount must be less than the regular price.";
  //   }
  // }

  const stock = Number(values.stock);
  if (values.stock.trim() === "" || !Number.isInteger(stock) || stock < 0) {
    errors.stock = "Enter a whole stock quantity of 0 or more.";
  }

  return errors;
}

/**
 * Product form for store managers: validates input, optionally uploads
 * the product image, then saves.
 * - without `product`: creates a new product (POST /api/v1/products),
 * - with `product`: edits that product (PATCH /api/v1/products/:id),
 *   prefilled with its current values.
 */
export function ProductForm({ product }: { product?: Product } = {}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [category, setCategory] = useState(product?.category ?? "");
  const [unit, setUnit] = useState(product?.unit ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [discountPrice, setDiscountPrice] = useState(
    product?.discountPrice !== undefined ? String(product.discountPrice) : "",
  );
  const [stock, setStock] = useState(product ? String(product.stock) : "");
  const [isAvailable, setIsAvailable] = useState(product?.isAvailable ?? true);

  const existingImage = product?.image || null;
  const [imagePreview, setImagePreview] = useState<string | null>(existingImage);
  const [imageUrl, setImageUrl] = useState<string | null>(existingImage);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  // Revoke the object URL when the form unmounts.
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const clearFieldError = (field: FieldName) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const handleRemoveImage = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setImagePreview(null);
    setImageUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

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
    setImagePreview(preview);
    setImageUrl(null);
    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(`${API_BASE_URL}/api/v1/upload/profile`, {
        method: "POST",
        body: formData,
        // Never let a hung upload keep the Save button disabled.
        signal: AbortSignal.timeout(30_000),
      });
      const payload = (await response.json().catch(() => null)) as {
        url?: string;
        message?: string;
      } | null;

      if (!response.ok || !payload?.url) {
        throw new Error(payload?.message ?? "The image could not be uploaded.");
      }
      setImageUrl(payload.url);
    } catch (error) {
      handleRemoveImage();
      const description =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError")
          ? "The upload timed out. Please try again."
          : error instanceof Error
            ? error.message
            : "Please try again.";
      toast.add({
        type: "error",
        title: "Image upload failed",
        description,
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || uploadingImage) return;

    const nextErrors = validate({
      name,
      category,
      unit,
      price,
      // discountPrice,
      stock,
    });
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        category,
        unit,
        price: Number(price),
        ...(discountPrice.trim() !== ""
          ? { discountPrice: Number(discountPrice) }
          : {}),
        stock: Number(stock),
        isAvailable,
        ...(imageUrl ? { image: imageUrl } : {}),
      };

      if (product) {
        const updated = await updateProduct(product._id, payload);
        toast.add({
          type: "success",
          title: "Product updated",
          description: `"${updated.name}" has been saved.`,
        });
      } else {
        const created = await createProduct(payload);
        toast.add({
          type: "success",
          title: "Product saved",
          description: `"${created.name}" is now listed in your store.`,
        });
      }
      router.push("/dashboard/store-manager/products");
    } catch (error) {
      toast.add({
        type: "error",
        title: product ? "Could not update product" : "Could not save product",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid gap-6 lg:grid-cols-3"
    >
      <div className="flex flex-col gap-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Product information</CardTitle>
            <CardDescription>
              Basic details shown to customers in the shop.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="product-name">Product name</Label>
              <Input
                id="product-name"
                name="name"
                placeholder="e.g. Fresh tomatoes"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  clearFieldError("name");
                }}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name}</p>
              )}
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="product-description">Description</Label>
              <Textarea
                id="product-description"
                name="description"
                rows={4}
                placeholder="Short, accurate description of the product"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label id="product-category-label">Category</Label>
              <Select
                items={CATEGORY_ITEMS}
                value={category}
                onValueChange={(value) => {
                  setCategory(value ?? "");
                  clearFieldError("category");
                }}
              >
                <SelectTrigger
                  aria-labelledby="product-category-label"
                  className="w-full"
                >
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY_ITEMS)
                    .filter(([value]) => value !== "")
                    .map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-xs text-destructive">{errors.category}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label id="product-unit-label">Unit</Label>
              <Select
                items={UNIT_ITEMS}
                value={unit}
                onValueChange={(value) => {
                  setUnit(value ?? "");
                  clearFieldError("unit");
                }}
              >
                <SelectTrigger
                  aria-labelledby="product-unit-label"
                  className="w-full"
                >
                  <SelectValue placeholder="Select a unit" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(UNIT_ITEMS)
                    .filter(([value]) => value !== "")
                    .map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {errors.unit && (
                <p className="text-xs text-destructive">{errors.unit}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pricing and inventory</CardTitle>
            <CardDescription>
              Regular price, optional discount and available stock.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="product-price">Regular price (৳)</Label>
              <Input
                id="product-price"
                name="price"
                type="number"
                min={0}
                step="0.01"
                placeholder="0.00"
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value);
                  clearFieldError("price");
                }}
                aria-invalid={Boolean(errors.price)}
              />
              {errors.price && (
                <p className="text-xs text-destructive">{errors.price}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="product-discount">Discount price (৳)</Label>
              <Input
                id="product-discount"
                name="discountPrice"
                type="number"
                min={0}
                step="0.01"
                placeholder="0.00"
                value={discountPrice}
                onChange={(event) => {
                  setDiscountPrice(event.target.value);
                  clearFieldError("discountPrice");
                }}
                aria-invalid={Boolean(errors.discountPrice)}
              />
              {errors.discountPrice && (
                <p className="text-xs text-destructive">{errors.discountPrice}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="product-stock">Stock quantity</Label>
              <Input
                id="product-stock"
                name="stock"
                type="number"
                min={0}
                placeholder="0"
                value={stock}
                onChange={(event) => {
                  setStock(event.target.value);
                  clearFieldError("stock");
                }}
                aria-invalid={Boolean(errors.stock)}
              />
              {errors.stock && (
                <p className="text-xs text-destructive">{errors.stock}</p>
              )}
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border p-3 sm:col-span-3">
              <div className="grid gap-0.5">
                <Label htmlFor="product-available">Available for sale</Label>
                <p className="text-xs text-muted-foreground">
                  Turn off to temporarily hide this product from the shop.
                </p>
              </div>
              <Switch
                id="product-available"
                checked={isAvailable}
                onCheckedChange={setIsAvailable}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Product image</CardTitle>
            <CardDescription> JPG, PNG or WEBP, up to 2 MB.</CardDescription>
          </CardHeader>
          <CardContent>
            <input
              ref={fileInputRef}
              id="product-image"
              type="file"
              accept={ALLOWED_IMAGE_TYPES.join(",")}
              className="sr-only"
              onChange={handleImageSelect}
            />

            {imagePreview ? (
              <div className="relative mx-auto w-full max-w-52 overflow-hidden rounded-xl border">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img
                  src={imagePreview}
                  alt="Product image preview"
                  className="aspect-square w-full object-cover"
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
                    aria-label="Remove product image"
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
                  <p className="font-medium">Drop an image here</p>
                  <p className="text-xs text-muted-foreground">
                    or use the button below
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose file
                </Button>
              </div>
            )}

            {uploadingImage && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Uploading image…
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{product ? "Update" : "Publish"}</CardTitle>
            <CardDescription>
              {product
                ? "Save your changes — they apply to the shop right away."
                : "The product will be visible in your store only."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button
              type="submit"
              disabled={submitting || uploadingImage}
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {submitting ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : product ? (
                <Save aria-hidden="true" className="size-4" />
              ) : (
                <PackagePlus aria-hidden="true" className="size-4" />
              )}
              {submitting
                ? "Saving…"
                : product
                  ? "Save changes"
                  : "Save product"}
            </Button>
            <Link
              href="/dashboard/store-manager/products"
              className={buttonVariants({ variant: "outline" })}
            >
              Cancel
            </Link>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
