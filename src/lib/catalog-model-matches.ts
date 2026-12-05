import { formatPrice, getPriceNumber } from "@/lib/product-pricing";
import { productImageCandidates, productImageTones } from "@/lib/product-image-candidates";
import { productPath } from "@/lib/route-paths";

type MatchingPosition = {
  sku: string;
  modelSlug: string;
  memory: string;
  color: string;
  sim: string;
  price: string;
  images?: string[];
  colorHex?: string;
  product: { slug: string; price: string; image?: string; images?: string[] };
};

export function getMatchedConfiguration<T extends MatchingPosition>(group: readonly T[]) {
  const first = group[0];
  const selection: Partial<Record<"memory" | "color" | "sim", string>> = {};
  const query = new URLSearchParams();
  if (group.length === 1) query.set("sku", first.sku);
  for (const key of ["memory", "color", "sim"] as const) {
    const value = first[key];
    if (value && group.every(position => position[key] === value)) {
      selection[key] = value;
      query.set(key, value);
    }
  }
  const images = selection.color ? productImageCandidates({ images: group.flatMap(position => position.images ?? []) }) : [];
  const image = images[0] ?? "";
  const suffix = query.toString();
  return { selection, image, images, colorHex: selection.color ? first.colorHex : undefined, href: `${productPath(first.modelSlug)}${suffix ? `?${suffix}` : ""}` };
}

// Keep the search/filter ranking of the first matching position, but render each model only once.
export function groupCatalogModelMatches<T extends MatchingPosition>(positions: readonly T[]): Array<{product: T["product"]; href: string}> {
  const groups = new Map<string, T[]>();
  for (const position of positions) {
    const group = groups.get(position.modelSlug);
    if (group) group.push(position);
    else groups.set(position.modelSlug, [position]);
  }

  return Array.from(groups.values()).map(group => {
    const first = group[0];
    const { selection, image, images, href } = getMatchedConfiguration(group);
    const prices = group.map(position => getPriceNumber(position.price)).filter(price => price > 0);
    const min = prices.length ? Math.min(...prices) : 0;
    const max = prices.length ? Math.max(...prices) : 0;
    const price = !min ? "Цена по запросу" : min === max ? formatPrice(min) : `от ${formatPrice(min)} до ${formatPrice(max)}`;
    const product = { ...first.product, price, ...(selection.color ? { image, images, imageTones: productImageTones(group) } : {}) } as T["product"];
    return { product, href };
  });
}
