import { permanentRedirect } from "next/navigation";
import { CatalogView } from "@/components/catalog-view";
import { catalogViewData, getPublicCatalogData } from "@/lib/public-catalog-db";
import { brandPath, brandSlug } from "@/lib/route-paths";
import { catalogHasFilters, pageMetadata, publicPages, seoQueryString } from "@/lib/store-seo";
import { newCatalogShuffleSeed, readCatalogSort } from "@/lib/catalog-order";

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
  const queryParams = seoQueryString(query);
  const onlyPopular = queryParams.get("popular") === "1";
  const sort = readCatalogSort(queryParams.get("sort"), onlyPopular);
  const initialBrand = typeof query.brand === "string" ? query.brand : query.brand?.[0];
  if (initialBrand) {
    const brand = catalog.products.find(product => brandSlug(product.brand) === brandSlug(initialBrand))?.brand;
    queryParams.delete("brand");
    const remaining = Object.fromEntries(queryParams);
    if (brand && !catalogHasFilters(remaining)) {
      permanentRedirect(`${brandPath(brand)}${queryParams.size ? `?${queryParams}` : ""}`);
    }
  }

  const shuffleSeed = newCatalogShuffleSeed();
  return (
    <CatalogView
      key={shuffleSeed}
      initialBrand={initialBrand}
      initialOnlyPopular={onlyPopular}
      initialSort={sort}
      initialShuffleSeed={shuffleSeed}
      {...catalogViewData(catalog)}
    />
  );
}
