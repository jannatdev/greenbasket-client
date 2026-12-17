"use client";

import { ImagePlus, PackagePlus } from "lucide-react";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const CATEGORY_ITEMS: Record<string, string> = {
  "": "Select a category",
  fruits: "Fruits",
  vegetables: "Vegetables",
  dairy: "Dairy & Eggs",
  bakery: "Bakery",
  "meat-fish": "Meat & Fish",
  beverages: "Beverages",
  snacks: "Snacks",
  household: "Household",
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

/**
 * UI-only product creation form for store managers.
 * Validation, image upload and submission are added in a later phase.
 */
export function ProductForm() {
  return (
    <form
      onSubmit={(event) => event.preventDefault()}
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
              <Input id="product-name" name="name" placeholder="e.g. Fresh tomatoes" />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="product-description">Description</Label>
              <Textarea
                id="product-description"
                name="description"
                rows={4}
                placeholder="Short, accurate description of the product"
              />
            </div>
            <div className="grid gap-2">
              <Label id="product-category-label">Category</Label>
              <Select items={CATEGORY_ITEMS} defaultValue="">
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
            </div>
            <div className="grid gap-2">
              <Label id="product-unit-label">Unit</Label>
              <Select items={UNIT_ITEMS} defaultValue="">
                <SelectTrigger aria-labelledby="product-unit-label" className="w-full">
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
              />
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
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="product-stock">Stock quantity</Label>
              <Input
                id="product-stock"
                name="stock"
                type="number"
                min={0}
                placeholder="0"
              />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border p-3 sm:col-span-3">
              <div className="grid gap-0.5">
                <Label htmlFor="product-available">Available for sale</Label>
                <p className="text-xs text-muted-foreground">
                  Turn off to temporarily hide this product from the shop.
                </p>
              </div>
              <Switch id="product-available" name="isAvailable" defaultChecked />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Product image</CardTitle>
            <CardDescription> JPG or PNG, up to 5 MB.</CardDescription>
          </CardHeader>
          <CardContent>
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
              <Button type="button" variant="outline" size="sm">
                Choose file
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Publish</CardTitle>
            <CardDescription>
              The product will be visible in your store only.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button
              type="submit"
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <PackagePlus aria-hidden="true" className="size-4" />
              Save product
            </Button>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
