/** Ordered, unique image URLs belonging to the current card or matched configuration. */
export function productImageCandidates(product: { image?: string; images?: string[] }): string[] {
  return Array.from(new Set([product.image, ...(product.images ?? [])]
    .filter((value): value is string => typeof value === "string" && Boolean(value.trim()))
    .map(value => value.trim())));
}

export function nextProductImage(images: readonly string[], failed: readonly string[]) {
  return images.find(image => !failed.includes(image)) ?? "";
}

/** Match the backdrop to the actual photo, not to the first swatch on the card. */
export function productImageTones(positions: readonly { colorHex?: string; images?: string[] }[]): Record<string, string> {
  const tones = new Map<string, string>();
  for (const position of positions) {
    const tone = position.colorHex?.trim().toLowerCase();
    if (!tone || !/^#[0-9a-f]{6}$/.test(tone)) continue;
    for (const image of productImageCandidates(position)) {
      const previous = tones.get(image);
      // A shared image with conflicting color metadata should stay neutral.
      tones.set(image, previous === undefined || previous === tone ? tone : "");
    }
  }
  return Object.fromEntries(tones);
}

export function productImageTone(image: string, tones?: Record<string, string>): string {
  const color = tones?.[image];
  return typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color) ? color : "#b8bec7";
}
