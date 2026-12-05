import { permanentRedirect } from "next/navigation";
import { CatalogView } from "@/components/catalog-view";
import { catalogViewData, getPublicCatalogData } from "@/lib/public-catalog-db";
import { brandPath, brandSlug } from "@/lib/route-paths";
import { catalogHasFilters, pageMetadata, publicPages, seoQueryString } from "@/lib/store-seo";

export const dynamic = "force-dynamic";
type CatalogQuery = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const [title, description] = publicPages["/catalog"];
  return pageMetadata({ path: "/catalog", title, description, index: !catalogHasFilters(await searchParams) });
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<CatalogQuery>;
}) {
  const [catalog, query] = await Promise.all([getPublicCatalogData(), searchParams]);
  const initialBrand = typeof query.brand === "string" ? query.brand : query.brand?.[0];
  if (initialBrand) {
    const brand = catalog.products.find(product => brandSlug(product.brand) === brandSlug(initialBrand))?.brand;
    const filters = seoQueryString(query);
    filters.delete("brand");
    const remaining = Object.fromEntries(filters);
    if (brand && !catalogHasFilters(remaining)) {
      permanentRedirect(`${brandPath(brand)}${filters.size ? `?${filters}` : ""}`);
    }
  }

  return (
    <CatalogView
      key={initialBrand ?? ""}
      initialBrand={initialBrand}
      {...catalogViewData(catalog)}
    />
  );
}
