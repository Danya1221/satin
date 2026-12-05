import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { BreadcrumbData } from "@/components/json-ld";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BrandProductGrid } from "@/components/catalog-studio";
import { getPublicBrandProducts } from "@/lib/public-catalog-db";
import { brandPath, brandSlug, decodeRouteSegment } from "@/lib/route-paths";
import { noIndex, pageMetadata, seoQueryString } from "@/lib/store-seo";
import { newCatalogShuffleSeed, shuffleCatalogItems } from "@/lib/catalog-order";

type Props = {
  params: Promise<{ brand: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const getProducts = cache(getPublicBrandProducts);

export async function generateMetadata({ params }: Props) {
  const products = await getProducts(brandSlug((await params).brand));
  const first = products[0];
  if (!first) return { title: "Бренд не найден", ...noIndex };
  const categories = [...new Set(products.map(product => product.categoryName.toLowerCase()))].slice(0, 5);
  return pageMetadata({
    path: brandPath(first.brand),
    title: `${first.brand} — техника, модели и цены`,
    description: `Техника ${first.brand} в каталоге магазина. ${categories.join(", ")}. Проверьте цены, комплектации и наличие.`,
    image: first.image,
    imageAlt: first.name,
  });
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { brand } = await params;
  const products = await getProducts(brandSlug(brand));
  const name = products[0]?.brand;
  if (!name) notFound();
  const path = brandPath(name);
  if (decodeRouteSegment(brand) !== brandSlug(name)) {
    const query = seoQueryString(await searchParams);
    permanentRedirect(`${path}${query.size ? `?${query}` : ""}`);
  }

  return <main className="storefront storefront-page store-catalog-studio">
    <div className="storefront-shell">
      <SiteHeader />
      <BreadcrumbData items={[{ name: "Главная", path: "/" }, { name: "Каталог", path: "/catalog" }, { name, path }]} />
      <section className="store-section py-6 sm:py-9">
        <nav className="mb-4 text-sm text-muted" aria-label="Хлебные крошки">
          <Link href="/catalog">Каталог</Link><span aria-hidden="true"> / </span><span aria-current="page">{name}</span>
        </nav>
        <div className="studio-catalog-heading mb-6"><h1>{name}</h1></div>
        <BrandProductGrid products={shuffleCatalogItems(products, newCatalogShuffleSeed()).map(({ slug, name, price, colors, brand, image, images, isNew }) => ({
          slug, name, price, colors, brand, image, images, isNew,
        }))} />
      </section>
      <SiteFooter />
    </div>
  </main>;
}
