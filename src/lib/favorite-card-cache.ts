import type { StoreProduct } from "@/components/store-product-card";
import { productImageCandidates } from "@/lib/product-image-candidates";

const key = (slug: string) => "netizen-favorite-card:" + slug;
export const FAVORITE_CARD_MAX_AGE = 60_000;

export function readFavoriteCard(slug: string): { product: StoreProduct; savedAt: number } | null {
  try {
    const entry = JSON.parse(localStorage.getItem(key(slug)) ?? "null");
    if (entry?.product?.slug !== slug || typeof entry.product.name !== "string" ||
      typeof entry.savedAt !== "number" || Date.now() - entry.savedAt > 10 * FAVORITE_CARD_MAX_AGE) return null;
    return entry;
  } catch {
    return null;
  }
}

export function saveFavoriteCard(product: StoreProduct) {
  const { slug, name, brand, price, colors, isNew, isPopular } = product;
  const images = productImageCandidates(product).filter(image => !image.startsWith("data:")).slice(0, 5);
  const imageTones = Object.fromEntries(images.flatMap(image =>
    product.imageTones?.[image] ? [[image, product.imageTones[image]]] : []
  ));
  try {
    localStorage.setItem(key(slug), JSON.stringify({
      product: { slug, name, brand, price, colors, isNew, isPopular, images, imageTones },
      savedAt: Date.now(),
    }));
  } catch { /* The product list can still load without cached cards. */ }
}

export function forgetFavoriteCard(slug: string) {
  try { localStorage.removeItem(key(slug)); } catch {}
}
