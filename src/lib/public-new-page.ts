import "server-only";
import type { HomePayload } from "@/app/home-client";
import { getPageBlocks } from "@/lib/page-builder-db";
import { getPublicCollectionProducts } from "@/lib/public-catalog-db";
import { getPublicCategoriesFromDb } from "@/lib/public-categories-db";
import { getSiteBanners, getSiteBenefits } from "@/lib/site-content-library-db";

export async function getPublicNewPage(): Promise<HomePayload> {
  const pageBlocks = await getPageBlocks("new");
  const enabled = pageBlocks.filter(block => block.enabled);
  const usesCatalog = enabled.some(block =>
    block.type === "popular-products" || (block.type === "product-carousel" && block.settings?.filter !== "new")
  );
  const needsArrivals = enabled.some(block =>
    block.type === "new-arrivals" || block.type === "product-carousel"
  );
  const [products, categories, banners, benefits] = await Promise.all([
    usesCatalog || needsArrivals ? getPublicCollectionProducts({ arrivalsOnly: !usesCatalog }) : [],
    enabled.some(block => block.type === "category-grid") ? getPublicCategoriesFromDb() : [],
    enabled.some(block => block.type === "hero" || (block.type === "promo-banner" && block.settings?.bannerId))
      ? getSiteBanners({ activeOnly: true }) : [],
    enabled.some(block => block.type === "benefits") ? getSiteBenefits({ activeOnly: true, placement: "store" }) : [],
  ]);
  return { pageBlocks, products, categories, banners, benefits };
}
