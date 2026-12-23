"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package } from "lucide-react";

import { fetchProduct } from "@/lib/api/products";
import type { Product } from "@/lib/types";
import { ProductForm } from "@/components/dashboard/product-form";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

/**
 * `/dashboard/store-manager/products/[id]/edit` — prefills the shared
 * product form with the product loaded from GET /api/v1/products/:id and
 * saves via PATCH /api/v1/products/:id.
 */
export default function EditProductPage({ params }: EditProductPageProps) {
  const [productId, setProductId] = useState<string | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Unwrap the route param once (App Router params are async).
  useEffect(() => {
    let cancelled = false;
    void params.then((value) => {
      if (!cancelled) setProductId(value.id);
    });
    return () => {
      cancelled = true;
    };
  }, [params]);

  useEffect(() => {
    if (!productId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const next = await fetchProduct(productId);
        if (!cancelled) setProduct(next);
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof Error
              ? caught.message
              : "The product could not be loaded.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Edit Product" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-6 lg:col-span-2">
            <Skeleton className="h-56 w-full rounded-2xl bg-muted" />
            <Skeleton className="h-56 w-full rounded-2xl bg-muted" />
          </div>
          <div className="flex flex-col gap-6">
            <Skeleton className="h-72 w-full rounded-2xl bg-muted" />
            <Skeleton className="h-32 w-full rounded-2xl bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Edit Product" />
        <Card>
          <CardHeader className="items-center text-center">
            <Package aria-hidden="true" className="size-9 text-muted-foreground" />
            <CardTitle>Product not found</CardTitle>
            <CardDescription>
              {error ??
                "This product may have been removed or the link is out of date."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button
              render={<Link href="/dashboard/store-manager/products" />}
              variant="outline"
            >
              Back to products
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Edit Product"
        description={`Update the details of "${product.name}".`}
        actions={
          <Link
            href="/dashboard/store-manager/products"
            className={buttonVariants({ variant: "outline" })}
          >
            Back to products
          </Link>
        }
      />
      {/* Keyed so a different id remounts the form with fresh values. */}
      <ProductForm key={product._id} product={product} />
    </div>
  );
}
