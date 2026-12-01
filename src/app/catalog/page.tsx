import { CatalogView } from "@/components/catalog-view";
import { getPublicCatalogData } from "@/lib/public-catalog-db";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string | string[] }>;
}) {
  const [catalog, query] = await Promise.all([getPublicCatalogData(), searchParams]);
  const initialBrand = typeof query.brand === "string" ? query.brand : query.brand?.[0];

  return (
    <CatalogView
      key={initialBrand ?? ""}
      initialBrand={initialBrand}
      productsData={catalog.products}
      positionsData={catalog.positions}
      categoriesData={catalog.categories}
    />
  );
}
