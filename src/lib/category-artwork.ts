/** Built-in editorial category illustrations; administrator-uploaded images take precedence. */
const illustrated = new Set([
  "smartphones", "laptops", "tablets", "headphones", "watches", "accessories",
  "home", "vacuums", "beauty", "monitors", "gaming", "tv",
]);

export const DEFAULT_HERO_ARTWORK = "/images/quantumm/showroom.webp";

export function categoryArtwork(slug: string) {
  return illustrated.has(slug) ? `/images/quantumm/${slug}.webp` : "";
}
