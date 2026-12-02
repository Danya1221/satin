import { NextRequest, NextResponse } from "next/server";
import { getPageBlocks, isPageKey } from "@/lib/page-builder-db";
import { getPublicCatalogData } from "@/lib/public-catalog-db";
import { getPublicNewPage } from "@/lib/public-new-page";
import { getSiteBanners, getSiteBenefits } from "@/lib/site-content-library-db";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const page = request.nextUrl.searchParams.get("page");
  if (!isPageKey(page)) return NextResponse.json({ error: "Страница не найдена." }, { status: 404 });
  try {
    if (page === "new") {
      return NextResponse.json(await getPublicNewPage(), { headers: { "Cache-Control": "no-store" } });
    }
    const blocks = await getPageBlocks(page);
    const needsCatalog = blocks.some(block =>
      block.enabled && (
        ["product-carousel", "popular-products", "new-arrivals"].includes(block.type) ||
        (block.type === "category-grid" && page !== "catalog")
      )
    );
    const [catalog, banners, benefits] = await Promise.all([
      needsCatalog ? getPublicCatalogData() : null,
      getSiteBanners({ activeOnly: true }), getSiteBenefits({ activeOnly: true, placement: "store" }),
    ]);
    const products = catalog?.productCards ?? [];
    return NextResponse.json({ pageBlocks: blocks, products, newArrivals: products.filter(product => product.isNew), categories: catalog?.categories ?? [], banners, benefits }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Не удалось загрузить настройки страницы." }, { status: 503 });
  }
}
