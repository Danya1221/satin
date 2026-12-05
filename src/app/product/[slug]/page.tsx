import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import {
  getPublicProductBySlug,
  getPublicProductSlugs,
} from "@/lib/public-catalog-db";
import { ProductDetailView } from "@/components/product-detail-view";
import { getSiteBenefits } from "@/lib/site-content-library-db";
import { appleCatalogAlias } from "@/lib/apple-catalog-aliases";
import { BreadcrumbData, JsonLd } from "@/components/json-ld";
import { categoryPath, decodeRouteSegment, productPath } from "@/lib/route-paths";
import { noIndex, pageMetadata, seoQueryString } from "@/lib/store-seo";
import { productStructuredData } from "@/lib/product-structured-data";

export const dynamic = "force-dynamic";
const getProduct = cache(getPublicProductBySlug);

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
  const data = await getProduct(slug);

  if (!data) {
    return { title: "Товар не найден", ...noIndex };
  }

  return pageMetadata({
    path: productPath(data.product.slug),
    title: `${data.product.name} — заказать`,
    description: data.product.shortDescription.trim() || data.product.description.trim() ||
      `${data.product.name} в каталоге магазина. Фото, характеристики, комплектации, цены и наличие.`,
    image: data.product.image,
    imageAlt: data.product.name,
  });
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = seoQueryString(await searchParams);
  const data = await getProduct(slug);
  const alias = data ? undefined : appleCatalogAlias(decodeRouteSegment(slug));
  const target = data ?? (alias ? await getProduct(alias) : null);
  if (!target) notFound();
  const path = productPath(target.product.slug);
  if (decodeRouteSegment(slug) !== target.product.slug || target.resolvedSku) {
    if (!query.has("sku") && target.resolvedSku) query.set("sku", target.resolvedSku);
    permanentRedirect(`${path}${query.size ? `?${query}` : ""}`);
  }

  const requestedSku = query.get("sku") || "";
  const selectedPosition = requestedSku
    ? target.positions.find((position) => position.sku === requestedSku)
    : undefined;
  const requestedSelection = { memory: query.get("memory") ?? undefined, color: query.get("color") ?? undefined, sim: query.get("sim") ?? undefined };
  const initialSelection = target.positions.some(position => Object.entries(requestedSelection).every(([key, value]) => !value || position[key as "memory" | "color" | "sim"] === value)) ? requestedSelection : {};
  const benefits = await getSiteBenefits({
    activeOnly: true,
    placement: "product",
    fallbackPlacement: "store",
  });

  return (
    <>
    <BreadcrumbData items={[
      { name: "Главная", path: "/" }, { name: "Каталог", path: "/catalog" },
      ...(target.categoryIsActive ? [{ name: target.product.categoryName, path: categoryPath(target.product.category) }] : []),
      { name: target.product.name, path },
    ]} />
    <JsonLd value={productStructuredData(target.product, target.positions)} />
    <ProductDetailView
      key={JSON.stringify([target.product.slug, requestedSku, initialSelection])}
      initialSelection={initialSelection}
      product={target.product}
      positions={target.positions}
      selectedPosition={selectedPosition}
      benefits={benefits}
      relatedProducts={target.relatedProducts}
      similarProducts={target.similarProducts}
    />
    </>
  );
}
