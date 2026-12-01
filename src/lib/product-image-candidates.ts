/** Ordered, unique image URLs belonging to the current card or matched configuration. */
export function productImageCandidates(product: { image?: string; images?: string[] }): string[] {
  return Array.from(new Set([product.image, ...(product.images ?? [])]
    .filter((value): value is string => typeof value === "string" && Boolean(value.trim()))
    .map(value => value.trim())));
}

export function nextProductImage(images: readonly string[], failed: readonly string[]) {
  return images.find(image => !failed.includes(image)) ?? "";
}
