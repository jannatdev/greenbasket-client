"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Package, PackagePlus, Pencil, Trash2 } from "lucide-react";

import { deleteProduct, fetchProducts } from "@/lib/api/products";
import { categories } from "@/lib/data/categories";
import type { Product } from "@/lib/types";
import {
  DataTable,
  DataTableCard,
  type DataTableColumn,
} from "@/components/dashboard/data-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { TableSkeleton } from "@/components/dashboard/skeletons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/** Display names for the category slugs stored on each product. */
const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  categories.map((category) => [category.slug, category.name]),
);

const COLUMNS: DataTableColumn<Product>[] = [
  {
    key: "name",
    header: "Product",
    className: "min-w-56",
    cell: (product) => (
      <div className="flex items-center gap-3">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            width={40}
            height={40}
            unoptimized
            className="size-10 shrink-0 rounded-md border object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground"
          >
            <Package className="size-4" />
          </span>
        )}
        <div className="flex min-w-0 flex-col">
          <span className="font-medium">{product.name}</span>
          {product.description ? (
            <span className="text-xs text-muted-foreground line-clamp-1">
              {product.description}
            </span>
          ) : null}
        </div>
      </div>
    ),
  },
  {
    key: "category",
    header: "Category",
    cell: (product) => CATEGORY_LABELS[product.category] ?? product.category,
  },
  {
    key: "price",
    header: "Price",
    cell: (product) => (
      <div className="flex flex-col">
        <span className="font-medium">
          ৳{(product.discountPrice ?? product.price).toFixed(2)}
        </span>
        {product.discountPrice !== undefined ? (
          <span className="text-xs text-muted-foreground line-through">
            ৳{product.price.toFixed(2)}
          </span>
        ) : null}
      </div>
    ),
  },
  {
    key: "stock",
    header: "Stock",
    cell: (product) => (
      <span className={product.stock === 0 ? "text-destructive" : undefined}>
        {product.stock}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    cell: (product) =>
      product.isAvailable ? (
        <Badge variant="default">Available</Badge>
      ) : (
        <Badge variant="outline">Unavailable</Badge>
      ),
  },
  {
    key: "createdAt",
    header: "Added",
    cell: (product) =>
      new Date(product.createdAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
  },
];

/** Row actions: open the edit form, or ask to delete the product. */
const actionsColumn = (
  onDelete: (product: Product) => void,
): DataTableColumn<Product> => ({
  key: "actions",
  header: <span className="sr-only">Actions</span>,
  className: "w-44",
  cell: (product) => (
    <div className="flex items-center gap-2">
      <Link
        href={`/dashboard/store-manager/products/${product._id}/edit`}
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        <Pencil aria-hidden="true" className="size-3.5" />
        Edit
      </Link>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => onDelete(product)}
      >
        <Trash2 aria-hidden="true" className="size-3.5" />
        Delete
      </Button>
    </div>
  ),
});

/** Lists every product in the manager's store (GET /api/v1/products). */
export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);

  // Product waiting for the delete confirmation dialog.
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const columns = useMemo(() => [...COLUMNS, actionsColumn(setDeleteTarget)], []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const next = await fetchProducts({ mine: true });
        if (cancelled) return;
        setProducts(next);
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Products could not be loaded.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const handleRetry = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  /** Applies the confirmed deletion (the server re-checks ownership). */
  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const target = deleteTarget;
    setDeleting(true);

    try {
      await deleteProduct(target._id);
      setDeleteTarget(null);
      setProducts((prev) => prev.filter((row) => row._id !== target._id));
      toast.add({
        type: "success",
        title: "Product deleted",
        description: `"${target.name}" has been removed from your store.`,
      });
    } catch (caught) {
      toast.add({
        type: "error",
        title: "Could not delete product",
        description:
          caught instanceof Error ? caught.message : "Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Products"
        description="Every product currently listed in your store."
        actions={
          <Link
            href="/dashboard/store-manager/products/add"
            className={buttonVariants({ variant: "default" })}
          >
            <PackagePlus aria-hidden="true" className="size-4" />
            Add Product
          </Link>
        }
      />

      {loading ? (
        <DataTableCard
          title="All products"
          description="Loading the latest products…"
        >
          <TableSkeleton rows={5} columns={6} />
        </DataTableCard>
      ) : error ? (
        <DataTableCard
          title="All products"
          description="Products could not be loaded."
        >
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <AlertTriangle aria-hidden="true" className="size-8 text-destructive" />
            <div className="grid gap-1">
              <p className="font-medium">Could not load products</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className={buttonVariants({ variant: "outline" })}
            >
              Try again
            </button>
          </div>
        </DataTableCard>
      ) : (
        <DataTableCard
          title="All products"
          description="Newest products appear first — use the actions column to update or remove one."
        >
          <DataTable
            columns={columns}
            rows={products}
            rowKey={(product) => product._id}
            className="min-w-[56rem]"
            empty={{
              icon: Package,
              title: "No products yet",
              description:
                "Create your first product to start selling in your store.",
              action: (
                <Link
                  href="/dashboard/store-manager/products/add"
                  className={buttonVariants({ variant: "default" })}
                >
                  Add product
                </Link>
              ),
            }}
          />
        </DataTableCard>
      )}

      {/* Confirmation before a product is permanently removed. */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this product?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `"${deleteTarget.name}" will be permanently removed from your store and from the shop. This cannot be undone.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Keep product</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(event) => {
                // Keep the dialog open until the API call finishes.
                event.preventDefault();
                void confirmDelete();
              }}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete product"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
