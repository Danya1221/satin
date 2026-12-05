import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { brandPath, categoryPath, productPath } from "@/lib/route-paths";
import { publicPages, siteUrl } from "@/lib/store-seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([
    prisma.category.findMany({
      where: { status: "active" }, select: { slug: true, updatedAt: true },
    }),
    prisma.product.findMany({
      where: { status: "active", slug: { not: "catalog" } },
      select: { slug: true, updatedAt: true, brand: true, variants: {
        where: { status: { in: ["active", "out_of_stock"] } },
        orderBy: { updatedAt: "desc" }, take: 1, select: { updatedAt: true },
      } },
    }),
  ]);
  const brands = new Set(products.map(product => product.brand.trim()).filter(Boolean).map(brandPath));
  return [
    ...["/", ...Object.keys(publicPages), ...brands].map(path => ({ url: siteUrl(path) })),
    ...categories.map(({ slug, updatedAt }) => ({ url: siteUrl(categoryPath(slug)), lastModified: updatedAt })),
    ...products.map(({ slug, updatedAt, variants }) => ({
      url: siteUrl(productPath(slug)),
      lastModified: variants[0] && variants[0].updatedAt > updatedAt ? variants[0].updatedAt : updatedAt,
    })),
  ];
}
