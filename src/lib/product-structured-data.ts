import { getPriceNumber } from "@/lib/product-pricing";
import type { PublicProductModel, PublicProductPosition } from "@/lib/public-catalog-db";
import { productPath } from "@/lib/route-paths";
import { seoImage, seoText, siteUrl } from "@/lib/store-seo";

export function productStructuredData(product: PublicProductModel, positions: PublicProductPosition[]) {
  const url = siteUrl(productPath(product.slug));
  const groupId = `${url}#product`;
  const description = seoText(product.shortDescription || product.description, 500);
  const image = [...new Set([product.image, ...product.images].map(seoImage).filter(Boolean))].slice(0, 8);
  const brand = product.brand.trim();
  const common = {
    name: product.name,
    url,
    ...(description && { description }),
    ...(image.length > 0 && { image }),
    ...(brand && { brand: { "@type": "Brand", name: brand } }),
  };
  if (!positions.length) return { "@type": "Product", "@id": groupId, ...common };

  const variants = positions.map(position => {
    const variantUrl = `${url}?${new URLSearchParams({ sku: position.sku })}`;
    const variantImage = position.images.map(seoImage).filter(Boolean).slice(0, 8);
    const price = getPriceNumber(position.price);
    return {
      "@type": "Product",
      "@id": `${variantUrl}#product`,
      name: position.title || product.name,
      sku: position.sku,
      url: variantUrl,
      image: variantImage.length ? variantImage : image.length ? image : undefined,
      color: position.color || undefined,
      additionalProperty: [
        ...(position.memory ? [{ "@type": "PropertyValue", name: "Память", value: position.memory }] : []),
        ...(position.sim ? [{ "@type": "PropertyValue", name: "Подключение или версия", value: position.sim }] : []),
      ],
      ...(price > 0 && {
        offers: {
          "@type": "Offer", url: variantUrl, priceCurrency: "RUB", price,
          availability: position.status === "active" && position.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
      }),
    };
  });

  if (variants.length === 1) {
    const variant = variants[0];
    return { ...common, ...variant, "@id": groupId, url, image: variant.image ?? common.image };
  }

  const hasColorVariants = new Set(positions.map(position => position.color).filter(Boolean)).size > 1;
  return {
    "@type": "ProductGroup", "@id": groupId,
    ...common,
    productGroupID: product.slug,
    ...(hasColorVariants && { variesBy: ["https://schema.org/color"] }),
    hasVariant: variants.map(variant => ({ ...variant, inProductGroupWithID: product.slug })),
  };
}
