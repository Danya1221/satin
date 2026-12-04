import Link from "next/link";
import { AdminHeading } from "@/components/admin/admin-heading";
import { CommunityAdminClient } from "@/components/admin/community-admin-client";
import { AdminProductList } from "@/components/admin/admin-product-list";
import { StoreIcon } from "@/components/store-icon";
import { getAdminProductIndex } from "@/lib/admin-products-db";

export const dynamic = "force-dynamic";
type SearchParams = Record<string, string | string[] | undefined>;
function read(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

const tabs = [
  { key: "", title: "Товары" },
  { key: "reviews", title: "Отзывы" },
  { key: "questions", title: "Вопросы о товарах" },
] as const;

export default async function AdminProductsPage({ searchParams }: { searchParams?: Promise<SearchParams> }) {
  const params = (await searchParams) ?? {};
  const section = read(params.section);
  const community = section === "reviews" || section === "questions";
  const products = community ? [] : await getAdminProductIndex();

  return (
    <main className="admin-record-workspace">
      <AdminHeading title="Товары" description="Карточки моделей, фотографии и переход к комплектациям."
        actions={<><Link href="/nz-console/positions" className="admin-secondary-button">Цены и остатки</Link><Link href="/nz-console/products/new" className="admin-primary-button"><StoreIcon name="plus" />Добавить товар</Link></>} />
      <nav className="admin-editor-tabs" aria-label="Разделы товаров">
        {tabs.map(tab => (
          <Link className="admin-secondary-button" key={tab.key}
            href={tab.key ? `/nz-console/products?section=${tab.key}` : "/nz-console/products"}
            aria-current={(community ? section : "") === tab.key ? "page" : undefined} prefetch={false}>{tab.title}</Link>
        ))}
      </nav>
      {community
        ? <CommunityAdminClient key={section} initialTab={section === "reviews" ? "reviews" : "questions"} hideTabs />
        : <AdminProductList products={products.map(product => ({
          id: product.id, slug: product.slug, name: product.name, brand: product.brand, categorySlug: product.categorySlug,
          categoryName: product.categoryName, status: product.status, variantsCount: product.variantsCount,
          minPrice: product.minPrice, stockTotal: product.stockTotal, sortOrder: product.sortOrder,
        }))} initialQuery={read(params.q)} initialBrand={read(params.brand)} initialCategory={read(params.category)} initialStatus={read(params.status)} />}
    </main>
  );
}
