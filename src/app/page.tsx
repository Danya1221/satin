import { getPublicCatalogData } from "@/lib/public-catalog-db";
import { getPublicPageBlocks } from "@/lib/page-builder-db";
import { getSiteEditorSettings } from "@/lib/site-settings-db";
import {
  getSiteBanners,
  getSiteBenefits,
} from "@/lib/site-content-library-db";
import HomeClient from "./home-client";
import { JsonLd } from "@/components/json-ld";
import { getSeoSettings, pageMetadata, siteUrl } from "@/lib/store-seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata() {
  const settings = await getSeoSettings();
  const name = settings?.branding.storeName?.trim() || "Quantumm";
  return pageMetadata({
    path: "/",
    title: settings?.seo.homeTitle?.trim() || `${name} — магазин техники и электроники`,
    description: settings?.seo.homeDescription?.trim() || "Смартфоны, ноутбуки, планшеты, наушники, телевизоры и другая электроника. Каталог моделей и комплектаций с ценами и наличием.",
  });
}

export default async function Page() {
  const [
    catalogResult,
    siteSettingsResult,
    pageBlocksResult,
    bannersResult,
    benefitsResult,
  ] = await Promise.allSettled([
    getPublicCatalogData(),
    getSiteEditorSettings(),
    getPublicPageBlocks("home"),
    getSiteBanners({ activeOnly: true }),
    getSiteBenefits({ activeOnly: true, placement: "store" }),
  ]);

  const catalog =
    catalogResult.status === "fulfilled"
      ? catalogResult.value
      : { categories: [], productCards: [] };

  const allProducts = catalog.productCards.filter(
    (product) => product.slug !== "catalog"
  );

  const configuredProducts = allProducts;

  const explicitNew = allProducts.filter((product) => product.isNew);

  const initialData = {
    categories: catalog.categories.map((category) => ({
      ...category,
      image: category.image || "",
    })),
    products: configuredProducts,
    popularProducts: configuredProducts.filter(
      (product) => product.isPopular
    ),
    newArrivals:
      explicitNew,
    pageBlocks:
      pageBlocksResult.status === "fulfilled"
        ? pageBlocksResult.value
        : undefined,
    siteSettings:
      siteSettingsResult.status === "fulfilled"
        ? siteSettingsResult.value
        : undefined,
    banners:
      bannersResult.status === "fulfilled"
        ? bannersResult.value
        : [],
    benefits:
      benefitsResult.status === "fulfilled"
        ? benefitsResult.value
        : [],
  };

  const name = initialData.siteSettings?.branding.storeName?.trim() || "Quantumm";
  return <>
    <JsonLd value={{ "@type": "WebSite", name, url: siteUrl("/") }} />
    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
    <HomeClient initialData={initialData as any} />
  </>;
}
