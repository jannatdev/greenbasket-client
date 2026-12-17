"use client";

import { ProductForm } from "@/components/dashboard/product-form";
import { PageHeader } from "@/components/dashboard/page-header";

/** UI-only product creation page for store managers. */
export default function AddProductPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Add Product"
        description="Create a new product for your assigned store."
      />
      <ProductForm />
    </div>
  );
}
