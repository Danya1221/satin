import { notFound, redirect } from "next/navigation";
import {
  getPublicProductBySlug,
  getPublicProductSlugs,
} from "@/lib/public-catalog-db";
import { ProductDetailView } from "@/components/product-detail-view";
import { getSiteBenefits } from "@/lib/site-content-library-db";
import { appleCatalogAlias } from "@/lib/apple-catalog-aliases";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  try {
    const slugs = await getPublicProductSlugs();

    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicProductBySlug(slug);

  if (!data) {
    return {
      title: "Товар не найден",
    };
  }

  return {
    title: `${data.product.name} — заказать`,
    description: data.product.shortDescription || data.product.description,
  };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sku?: string; memory?: string; color?: string; sim?: string }>;
}) {
  const { slug } = await params;
  const { sku, memory, color, sim } = await searchParams;

  const data = await getPublicProductBySlug(slug);

  if (!data) {
    const alias = appleCatalogAlias(slug);
    if (alias && (await getPublicProductBySlug(alias))) redirect(`/product/${alias}`);
    notFound();
  }

  const requestedSku = sku || data.resolvedSku;
  const selectedPosition = requestedSku
    ? data.positions.find((position) => position.sku === requestedSku)
    : undefined;
  const requestedSelection = { memory, color, sim };
  const initialSelection = data.positions.some(position => Object.entries(requestedSelection).every(([key, value]) => !value || position[key as "memory" | "color" | "sim"] === value)) ? requestedSelection : {};
  const benefits = await getSiteBenefits({
    activeOnly: true,
    placement: "product",
    fallbackPlacement: "store",
  });

  return (
    <ProductDetailView
      key={JSON.stringify([data.product.slug, requestedSku, initialSelection])}
      initialSelection={initialSelection}
      product={data.product}
      positions={data.positions}
      selectedPosition={selectedPosition}
      benefits={benefits}
      relatedProducts={data.relatedProducts}
      similarProducts={data.similarProducts}
    />
  );
}
