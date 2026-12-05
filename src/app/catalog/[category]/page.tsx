import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";

import { CatalogView } from "@/components/catalog-view";
import { catalogViewData, getPublicCatalogData } from "@/lib/public-catalog-db";
import {
  getPublicCategoryBySlug,
  getPublicCategorySlugs,
} from "@/lib/public-categories-db";
import { BreadcrumbData } from "@/components/json-ld";
import { categoryPath, decodeRouteSegment } from "@/lib/route-paths";
import { catalogHasFilters, noIndex, pageMetadata, seoQueryString } from "@/lib/store-seo";

export const dynamic = "force-dynamic";

const getCategory = cache(getPublicCategoryBySlug);

export async function generateStaticParams() {
  try {
    const slugs = await getPublicCategorySlugs();

    return slugs.map((category) => ({ category }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { category } = await params;
  const activeCategory = await getCategory(category);

  if (!activeCategory) {
    return { title: "Категория не найдена", ...noIndex };
  }

  return pageMetadata({
    path: categoryPath(activeCategory.slug),
    title: activeCategory.seoTitle.trim() || `${activeCategory.name} — модели и цены`,
    description: activeCategory.seoDescription.trim() || activeCategory.description.trim() ||
      `${activeCategory.name} в каталоге техники. Сравните популярные модели, доступные комплектации, цены и наличие.`,
    image: activeCategory.image,
    imageAlt: activeCategory.name,
    index: !catalogHasFilters(await searchParams),
  });
}

export default async function CatalogCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ category }, query] = await Promise.all([params, searchParams]);
  const initialBrand = typeof query.brand === "string" ? query.brand : query.brand?.[0];

  const [activeCategory, catalog] = await Promise.all([
    getCategory(category),
    getPublicCatalogData(),
  ]);

  if (!activeCategory) {
    notFound();
  }

  const path = categoryPath(activeCategory.slug);
  if (decodeRouteSegment(category) !== activeCategory.slug) {
    const filters = seoQueryString(query);
    permanentRedirect(`${path}${filters.size ? `?${filters}` : ""}`);
  }
  return (
    <>
    <BreadcrumbData items={[{ name: "Главная", path: "/" }, { name: "Каталог", path: "/catalog" }, { name: activeCategory.name, path }]} />
    <CatalogView
      key={initialBrand ?? ""}
      initialBrand={initialBrand}
      categoryId={activeCategory.slug}
      {...catalogViewData(catalog)}
    />
    </>
  );
}
