import { formatPrice, getPriceNumber } from "@/lib/product-pricing";

type MatchingPosition = {
  sku: string;
  modelSlug: string;
  memory: string;
  color: string;
  sim: string;
  price: string;
  product: { slug: string; price: string };
};

// Keep the search/filter ranking of the first matching position, but render each
// model only once. Pass uniquely determined options into its detail page.
export function groupCatalogModelMatches<T extends MatchingPosition>(positions: readonly T[]): Array<{product: T["product"]; href: string}> {
  const groups = new Map<string, T[]>();
  for (const position of positions) {
    const group = groups.get(position.modelSlug);
    if (group) group.push(position);
    else groups.set(position.modelSlug, [position]);
  }

  return Array.from(groups.values()).map(group => {
    const first = group[0];
    const query = new URLSearchParams();
    if (group.length === 1) query.set("sku", first.sku);
    for (const key of ["memory", "color", "sim"] as const) {
      const value = first[key];
      if (value && group.every(position => position[key] === value)) query.set(key, value);
    }
    const prices = group.map(position => getPriceNumber(position.price)).filter(price => price > 0);
    const min = prices.length ? Math.min(...prices) : 0;
    const max = prices.length ? Math.max(...prices) : 0;
    const price = !min ? "Цена по запросу" : min === max ? formatPrice(min) : `от ${formatPrice(min)} до ${formatPrice(max)}`;
    const product = { ...first.product, price } as T["product"];
    const suffix = query.toString();
    return { product, href: `/product/${encodeURIComponent(first.modelSlug)}${suffix ? `?${suffix}` : ""}` };
  });
}
