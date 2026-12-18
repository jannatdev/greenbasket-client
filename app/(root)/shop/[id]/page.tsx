import { Suspense } from "react";

import { ProductDetails } from "@/components/shop/product-details";

/** Awaits the dynamic `id` segment, then renders the product page body. */
async function ProductDetailsLoader({
  params,
}: {
  params: PageProps<"/shop/[id]">["params"];
}) {
  const { id } = await params;
  return <ProductDetails id={id} />;
}

/** `/shop/[id]` — details for a single product. */
export default function ProductDetailsPage(props: PageProps<"/shop/[id]">) {
  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 py-8">
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Loading product…</p>
        }
      >
        <ProductDetailsLoader params={props.params} />
      </Suspense>
    </section>
  );
}
