export type CatalogSort = "random" | "popular" | "price_asc" | "price_desc" | "new";

export function readCatalogSort(value: string | null, onlyPopular: boolean): CatalogSort {
  if (value === "random" || value === "popular" || value === "price_asc" || value === "price_desc" || value === "new") return value;
  return onlyPopular ? "popular" : "random";
}

export function newCatalogShuffleSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

// Use the same permutation for the server and browser throughout one catalog visit.
export function shuffleCatalogItems<T>(items: readonly T[], seed: number): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), seed | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    const fraction = ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
    const other = Math.floor(fraction * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}
