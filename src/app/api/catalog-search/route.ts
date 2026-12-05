import { productPath } from "@/lib/route-paths";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/product-pricing";
import { publicImageUrl } from "@/lib/public-image-urls";
import { buildCatalogSearch, scoreCatalogSearchTarget, type CatalogSearchIntent } from "@/lib/search-v2";
import { getMatchedConfiguration } from "@/lib/catalog-model-matches";

export const dynamic = "force-dynamic";

function getDiscount(price: number, oldPrice: number | null) {
  if (!oldPrice || oldPrice <= price || price <= 0) {
    return 0;
  }

  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

type SearchDbProduct = Awaited<ReturnType<typeof getSearchProducts>>[number];

async function getSearchProducts(query: string) {
  return prisma.product.findMany({
    where: {
      status: "active",
      ...(query
        ? {}
        : {
            OR: [{ isPopular: true }, { isNew: true }],
          }),
    },
    include: {
      category: true,
      variants: {
        where: {
          status: {
            in: ["active", "out_of_stock"],
          },
        },
        orderBy: [{ price: "asc" }, { createdAt: "asc" }],
      },
    },
    orderBy: query
      ? [{ sortOrder: "asc" }, { createdAt: "desc" }]
      : [{ isPopular: "desc" }, { isNew: "desc" }, { sortOrder: "asc" }],
    take: query ? 120 : 8,
  });
}

function getProductValues(product: SearchDbProduct) {
  return [product.name, product.brand, product.categorySlug, product.category?.name, product.description, product.shortDescription];
}

function rankProduct(product: SearchDbProduct, search: CatalogSearchIntent) {
  const values = getProductValues(product);
  const target = { category: product.categorySlug, sortOrder: product.sortOrder, modelName: product.name };
  const matches = product.variants.map(variant => ({
    variant,
    score: scoreCatalogSearchTarget(search, {
      ...target,
      values: [...values, variant.title, variant.sku, variant.slug, variant.memory, variant.color, variant.sim, variant.seoTitle, variant.seoDescription, variant.seoKeywords],
      configuration: { memory: variant.memory, color: variant.color, sim: variant.sim },
    }),
  })).filter(item => item.score > Number.NEGATIVE_INFINITY)
    .sort((a, b) => b.score - a.score || Number(b.variant.stock > 0) - Number(a.variant.stock > 0) || a.variant.price - b.variant.price);
  const requiresConfiguration = search.memoryTokens.length > 0 || search.colorTokens.length > 0 || search.simTokens.length > 0;
  const score = !search.hasQuery
    ? Number(product.isPopular) * 20 + Number(product.isNew) * 10 - Number(product.sortOrder ?? 100) / 100
    : matches[0]?.score ?? (!requiresConfiguration ? scoreCatalogSearchTarget(search, { ...target, values }) : Number.NEGATIVE_INFINITY);
  return { product, score, matches: matches.map(item => item.variant) };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") || "").trim();

  try {
    const products = await getSearchProducts(query);
    const search = buildCatalogSearch(query);

    const rankedProducts = products
      .map(product => rankProduct(product, search))
      .filter(item => item.score > Number.NEGATIVE_INFINITY)
      .sort((a, b) => b.score - a.score || Number(a.product.sortOrder ?? 100) - Number(b.product.sortOrder ?? 100))
      .slice(0, 8);

    const result = rankedProducts.map(({ product, matches }) => {
      const variant = matches.find(item => item.price > 0) ?? matches[0];
      const prices = matches.map(item => item.price).filter(price => price > 0);
      const minPrice = prices.length ? Math.min(...prices) : 0;
      const maxPrice = prices.length ? Math.max(...prices) : 0;
      const productImage = (Array.isArray(product.images) && product.images[0]) || product.image || "";
      const matched = search.hasQuery && matches.length ? getMatchedConfiguration(matches.map(item => ({
        ...item,
        modelSlug: product.slug,
        product: {slug: product.slug, price: ""},
        price: item.price > 0 ? formatPrice(item.price) : "",
        images: (item.images ?? []).map((image, index) => publicImageUrl("variant", item.sku, "images", image, index)),
      }))) : null;
      const image = matched?.selection.color
        ? matched.image
        : publicImageUrl("product", product.slug, "images", String(productImage), 0);
      const configuration = matched ? [matched.selection.memory, matched.selection.color, matched.selection.sim].filter(Boolean).join(" · ") : "";
      const oldPrice = matches.length === 1 ? variant?.oldPrice ?? null : null;
      return {
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        href: matched?.href ?? productPath(product.slug),
        configuration,
        colorHex: matched?.colorHex,
        image,
        price: minPrice ? (minPrice === maxPrice ? formatPrice(minPrice) : `от ${formatPrice(minPrice)} до ${formatPrice(maxPrice)}`) : "Цена по запросу",
        oldPrice: oldPrice ? formatPrice(oldPrice) : "",
        discount: getDiscount(minPrice, oldPrice),
      };
    });

    return NextResponse.json(
      { products: result },
      {
        headers: {
          "Cache-Control": query
            ? "private, max-age=15"
            : "public, max-age=120, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    console.error("Catalog search failed", error);
    return NextResponse.json({ products: [] }, { status: 200 });
  }
}
