import "server-only";
import { brandSlug, decodeRouteSegment } from "@/lib/route-paths";

import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/product-pricing";
import { collectionProducts } from "@/lib/collection-products";
import { getPublicCategoriesFromDb, type PublicCategory } from "@/lib/public-categories-db";
import { publicImageUrl, publicImageUrls } from "@/lib/public-image-urls";

export type ProductDescriptionBlock = {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  image: string;
  imageAlt: string;
  imageSide: "left" | "right";
  tone: "light" | "dark";
};

export type PublicProductModel = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  categoryName: string;
  price: string;
  description: string;
  shortDescription: string;
  descriptionBlocks: ProductDescriptionBlock[];
  characteristics: string;
  image: string;
  promoImage: string;
  images: string[];
  colors: string[];
  status: string;
  isNew: boolean;
  isPopular: boolean;
  sortOrder: number;
};

export type PublicProductPosition = {
  modelSlug: string;
  sku: string;
  slug: string;
  title: string;
  memory: string;
  color: string;
  colorHex: string;
  sim: string;
  price: string;
  oldPrice: string;
  stock: number;
  status: string;
  images: string[];
  seoTitle: string;
  seoDescription: string;
  relatedProductIds: string[];
};

export type PublicCatalogData = {
  products: PublicProductModel[];
  productCards: PublicProductModel[];
  positions: PublicProductPosition[];
  categories: PublicCategory[];
};

type ProductWithVariants = Awaited<ReturnType<typeof getDbProductsForPublicCatalog>>[number];


function toPublicProductImageUrls(product: Pick<ProductWithVariants, "slug">, images: string[]) {
  return publicImageUrls("product", product.slug, "images", images);
}

function toPublicDescriptionBlocks(product: ProductWithVariants) {
  return normalizeDescriptionBlocks(product.descriptionBlocks).map((block, index) => ({
    ...block,
    image: publicImageUrl("product", product.slug, `descriptionBlocks.${index}.image`, block.image),
  }));
}


function normalizeDescriptionBlocks(value: unknown): ProductDescriptionBlock[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item, index) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const record = item as Record<string, unknown>;
      const title = typeof record.title === "string" ? record.title : "";
      const text = typeof record.text === "string" ? record.text : "";
      const image = typeof record.image === "string" ? record.image : "";

      if (!title.trim() && !text.trim() && !image.trim()) {
        return null;
      }

      return {
        id: typeof record.id === "string" && record.id ? record.id : `block-${index}`,
        eyebrow: typeof record.eyebrow === "string" ? record.eyebrow : "",
        title,
        text,
        image,
        imageAlt: typeof record.imageAlt === "string" ? record.imageAlt : "",
        imageSide: record.imageSide === "left" ? "left" : "right",
        tone: record.tone === "dark" ? "dark" : "light",
      } satisfies ProductDescriptionBlock;
    })
    .filter((item): item is ProductDescriptionBlock => Boolean(item));
}

function getVariantStatus(status: string, stock: number) {
  if (status === "out_of_stock" || stock <= 0) {
    return "out_of_stock";
  }

  if (status === "draft" || status === "hidden") {
    return status;
  }

  return "active";
}

function getProductImages(product: Pick<ProductWithVariants, "images" | "image"> & { variants: Pick<ProductWithVariants["variants"][number], "images">[] }) {
  const productImages = Array.isArray(product.images)
    ? product.images.map(String).filter(Boolean)
    : [];

  if (productImages.length > 0) {
    return productImages;
  }

  if (product.image) {
    return [product.image];
  }

  return product.variants
    .flatMap((variant) => (Array.isArray(variant.images) ? variant.images : []))
    .map(String)
    .filter(Boolean);
}

function getProductColors(product: Pick<ProductWithVariants, "colors"> & { variants: Pick<ProductWithVariants["variants"][number], "color" | "colorHex">[] }) {
  // Model colors may contain labels ("Cosmic Blue"), not CSS colors.
  // The storefront palette must only contain valid, unique swatches.
  const normalizeHex = (value: string) => {
    const hex = value.trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(hex)) return hex;
    if (/^#[0-9a-f]{3}$/.test(hex)) {
      return "#" + hex.slice(1).split("").map((digit) => digit + digit).join("");
    }
    return "";
  };

  const swatches = new Map<string, string>();
  for (const variant of product.variants) {
    const hex = normalizeHex(variant.colorHex ?? "");
    if (!hex) continue;
    const name = variant.color.trim().toLowerCase() || hex;
    if (!swatches.has(name)) swatches.set(name, hex);
  }

  const colors = swatches.size
    ? Array.from(swatches.values())
    : product.colors.map(normalizeHex).filter(Boolean);
  return Array.from(new Set(colors));
}

function getPriceRange(variants: Pick<ProductWithVariants["variants"][number], "price">[]) {
  const prices = variants
    .map((variant) => Number(variant.price))
    .filter((price) => Number.isFinite(price) && price > 0);

  if (prices.length === 0) {
    return "Цена по запросу";
  }

  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  if (minPrice === maxPrice) {
    return formatPrice(minPrice);
  }

  return `от ${formatPrice(minPrice)} до ${formatPrice(maxPrice)}`;
}

function toPublicProduct(product: ProductWithVariants): PublicProductModel {
  const images = getProductImages(product);
  const publicImages = toPublicProductImageUrls(product, images);

  return {
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    category: product.categorySlug,
    categoryName: product.category?.name ?? product.categorySlug,
    price: getPriceRange(product.variants),
    description: product.description,
    shortDescription: product.shortDescription || product.description,
    descriptionBlocks: toPublicDescriptionBlocks(product),
    characteristics: product.characteristics ?? "",
    image: publicImages[0] ?? "",
    promoImage: publicImageUrl("product", product.slug, "promoImage", String(product.promoImage ?? "")),
    images: publicImages,
    colors: getProductColors(product),
    status: product.status,
    isNew: Boolean(product.isNew),
    isPopular: Boolean(product.isPopular),
    sortOrder: Number(product.sortOrder ?? 100),
  };
}

function toPublicPosition(
  variant: ProductWithVariants["variants"][number],
  product: ProductWithVariants
): PublicProductPosition {
  return {
    modelSlug: product.slug,
    sku: variant.sku,
    slug: variant.slug,
    title: variant.title,
    memory: variant.memory,
    color: variant.color,
    colorHex: variant.colorHex,
    sim: variant.sim,
    price: variant.price > 0 ? formatPrice(variant.price) : "Цена по запросу",
    oldPrice: variant.oldPrice ? formatPrice(variant.oldPrice) : "",
    stock: variant.price > 0 ? variant.stock : 0,
    status: getVariantStatus(variant.status, variant.price > 0 ? variant.stock : 0),
    images: publicImageUrls("variant", variant.sku, "images", Array.isArray(variant.images) ? variant.images : []),
    seoTitle: variant.seoTitle || `${variant.title} — купить в Quantumm`,
    seoDescription:
      variant.seoDescription ||
      `${variant.title} — конфигурация модели ${product.name}. Цена, наличие и доставка уточняются менеджером.`,
    relatedProductIds: Array.isArray(variant.relatedProductIds)
      ? variant.relatedProductIds
      : [],
  };
}

async function getDbProductsForPublicCatalog(brands?: string[]) {
  return prisma.product.findMany({
    where: {
      status: "active",
      ...(brands && { brand: { in: brands }, slug: { not: "catalog" } }),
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
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

export async function getPublicBrandProducts(slug: string) {
  const names = await prisma.product.findMany({
    where: { status: "active", slug: { not: "catalog" } },
    distinct: ["brand"],
    select: { brand: true },
  });
  const matchingNames = names.filter(({ brand }) => brand.trim() && brandSlug(brand) === slug).map(({ brand }) => brand);
  if (!matchingNames.length) return [];
  return (await getDbProductsForPublicCatalog(matchingNames)).map(toPublicProduct);
}
export async function getPublicCatalogData(): Promise<PublicCatalogData> {
  const [dbProducts, categories] = await Promise.all([
    getDbProductsForPublicCatalog(),
    getPublicCategoriesFromDb(),
  ]);
  const products = dbProducts.map(toPublicProduct);
  const positions = dbProducts.flatMap((product) =>
    product.variants.map((variant) => toPublicPosition(variant, product))
  );

  return {
    products,
    productCards: products,
    positions,
    categories,
  };
}

export async function getPublicCollectionProducts(selection: { slugs?: string[]; arrivalsOnly?: boolean }) {
  if (selection.slugs?.length === 0) return [];

  const products = await prisma.product.findMany({
    where: {
      status: "active",
      slug: { not: "catalog", in: selection.slugs },
      isNew: selection.arrivalsOnly ? true : undefined,
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      slug: true,
      name: true,
      brand: true,
      categorySlug: true,
      category: { select: { name: true } },
      shortDescription: true,
      description: true,
      promoImage: true,
      image: true,
      images: true,
      colors: true,
      isNew: true,
      isPopular: true,
      variants: {
        where: { status: { in: ["active", "out_of_stock"] } },
        orderBy: [{ price: "asc" }, { createdAt: "asc" }],
        select: { sku: true, price: true, color: true, colorHex: true, images: true },
      },
    },
  });

  const cards = products.map(product => ({
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    category: product.categorySlug,
    categoryName: product.category?.name ?? product.categorySlug,
    shortDescription: product.shortDescription || product.description,
    promoImage: publicImageUrl("product", product.slug, "promoImage", product.promoImage ?? ""),
    price: getPriceRange(product.variants),
    images: toPublicProductImageUrls(product, getProductImages(product)),
    colors: getProductColors(product),
    isNew: product.isNew,
    isPopular: product.isPopular,
  }));
  const photos = products.flatMap(product => product.variants.map(variant => ({
    modelSlug: product.slug,
    colorHex: variant.colorHex,
    images: publicImageUrls("variant", variant.sku, "images", variant.images),
  })));

  return collectionProducts(cards, photos);
}

export function catalogViewData(catalog: PublicCatalogData) {
  return {
    productsData: catalog.products.map(({ descriptionBlocks, characteristics, promoImage, ...product }) => product),
    positionsData: catalog.positions.map(({ seoTitle, seoDescription, relatedProductIds, ...position }) => position),
    categoriesData: catalog.categories,
  };
}

export async function getPublicProductBySlug(slug: string) {
  slug = decodeRouteSegment(slug);
  let resolvedSku = "";
  const direct = await prisma.product.findUnique({where:{slug},select:{id:true}});
  if(!direct) {
    const variants = await prisma.productVariant.findMany({where:{slug,status:{in:["active","out_of_stock"]},product:{status:"active"}},include:{product:{select:{slug:true}}},take:2});
    if(variants.length !== 1) return null;
    slug = variants[0].product.slug; resolvedSku = variants[0].sku;
  }
  const product = await prisma.product.findUnique({
    where: { slug },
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
  });

  if (!product || product.status !== "active") {
    return null;
  }

  const positions = product.variants.map((variant) => toPublicPosition(variant, product));
  const relatedIds = Array.from(
    new Set(product.variants.flatMap((variant) =>
      Array.isArray(variant.relatedProductIds) ? variant.relatedProductIds : [],
    )),
  );

  const relatedProducts = relatedIds.length
    ? await prisma.product.findMany({
        where: {
          id: { in: relatedIds },
          status: "active",
        },
        include: {
          category: true,
          variants: {
            where: {
              status: { in: ["active", "out_of_stock"] },
            },
            orderBy: [{ price: "asc" }, { createdAt: "asc" }],
          },
        },
      })
    : [];

  const relatedById = new Map(relatedProducts.map((item) => [item.id, item]));
  const excludedProductIds = [product.id, ...relatedIds];

  const categoryCandidates = await prisma.product.findMany({
    where: {
      id: { notIn: excludedProductIds },
      status: "active",
      categorySlug: product.categorySlug,
    },
    include: {
      category: true,
      variants: {
        where: {
          status: { in: ["active", "out_of_stock"] },
        },
        orderBy: [{ price: "asc" }, { createdAt: "asc" }],
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    take: 12,
  });

  const sortedCategoryCandidates = [...categoryCandidates].sort((a, b) => {
    const aSameBrand = a.brand === product.brand ? 0 : 1;
    const bSameBrand = b.brand === product.brand ? 0 : 1;

    return (
      aSameBrand - bSameBrand ||
      Number(a.sortOrder ?? 100) - Number(b.sortOrder ?? 100)
    );
  });

  let similarProducts = sortedCategoryCandidates.slice(0, 5);

  if (similarProducts.length < 5) {
    const alreadySelectedIds = [
      ...excludedProductIds,
      ...similarProducts.map((item) => item.id),
    ];

    const brandFallback = await prisma.product.findMany({
      where: {
        id: { notIn: alreadySelectedIds },
        status: "active",
        brand: product.brand,
      },
      include: {
        category: true,
        variants: {
          where: {
            status: { in: ["active", "out_of_stock"] },
          },
          orderBy: [{ price: "asc" }, { createdAt: "asc" }],
        },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 5 - similarProducts.length,
    });

    similarProducts = [...similarProducts, ...brandFallback];
  }

  return {
    resolvedSku,
    categoryIsActive: product.category?.status === "active" && product.category.slug === product.categorySlug,
    product: toPublicProduct(product),
    positions,
    relatedProducts: relatedIds
      .map((id) => relatedById.get(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map(toPublicProduct),
    similarProducts: similarProducts.map(toPublicProduct),
  };
}

export async function getPublicProductSlugs() {
  const products = await prisma.product.findMany({
    where: { status: "active" },
    select: { slug: true },
  });

  return products.map((product) => product.slug);
}
