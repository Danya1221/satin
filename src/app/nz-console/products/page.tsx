import Link from "next/link";
import { CommunityAdminClient } from "@/components/admin/community-admin-client";
import { getAdminProductIndex } from "@/lib/admin-products-db";
import { AdminProductList } from "@/components/admin/admin-product-list";

export const dynamic = "force-dynamic";
type SearchParams = Record<string, string | string[] | undefined>;
function read(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] || "" : value || ""; }

export default async function AdminProductsPage({ searchParams }: { searchParams?: Promise<SearchParams> }) {
  const params = (await searchParams) ?? {};
  const section = read(params.section);
  const community = section === "reviews" || section === "questions";
  const products = community ? [] : await getAdminProductIndex();
  return (
    <main className="min-h-screen bg-[#020814] px-4 py-5 text-white sm:px-6">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/nz-console" prefetch={false} className="text-sm text-white/50 hover:text-white">← Админка</Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Товары</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/nz-console/positions" prefetch={false} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Все позиции</Link>
            <Link href="/nz-console/products/new" prefetch={false} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">+ Добавить товар</Link>
          </div>
        </div>
        <nav className="mt-5 flex gap-2 border-b border-white/10">
          {[["","Товары"],["reviews","Отзывы"],["questions","Вопросы"]].map(([key,label]) => <Link key={key} href={key ? "/nz-console/products?section="+key : "/nz-console/products"} prefetch={false} className={`border-b-2 px-4 py-3 text-sm ${(community ? section : "") === key ? "border-blue-500 font-semibold text-white" : "border-transparent text-white/50 hover:text-white"}`}>{label}</Link>)}
        </nav>
        {community ? <div className="mt-5"><CommunityAdminClient key={section} initialTab={section === "reviews" ? "reviews" : "questions"} hideTabs /></div> : <AdminProductList products={products.map(p=>({id:p.id,slug:p.slug,name:p.name,brand:p.brand,categorySlug:p.categorySlug,categoryName:p.categoryName,status:p.status,variantsCount:p.variantsCount,minPrice:p.minPrice,stockTotal:p.stockTotal,sortOrder:p.sortOrder}))} initialQuery={read(params.q)} initialBrand={read(params.brand)} initialCategory={read(params.category)} initialStatus={read(params.status)} />}
      </div>
    </main>
  );
}
