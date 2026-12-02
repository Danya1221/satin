"use client";

import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import type { StoreProduct } from "@/components/store-product-card";
import { StudioCatalogCard } from "@/components/catalog-studio";
import { CollectionHeader, CollectionEmpty } from "@/components/collection-studio";
import { useCollectionFavorites } from "@/components/use-collection-favorites";
import { FAVORITE_CARD_MAX_AGE, forgetFavoriteCard, readFavoriteCard, saveFavoriteCard } from "@/lib/favorite-card-cache";

async function loadFavorites(slugs: string[], signal: AbortSignal) {
  const requests = [];
  for (let index = 0; index < slugs.length; index += 40) {
    const params = new URLSearchParams(slugs.slice(index, index + 40).map(slug => ["slug", slug]));
    requests.push(fetch(`/api/collection-products?${params}`, { cache: "no-store", signal }).then(async response => {
      if (!response.ok) throw new Error();
      const data: { products: StoreProduct[] } = await response.json();
      return data.products;
    }));
  }
  return (await Promise.all(requests)).flat();
}

export default function FavoritesPage() {
  const [loaded, setLoaded] = useState(new Map<string, StoreProduct | null>());
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { slugs, toggle, ready } = useCollectionFavorites();
  const cached = useMemo(() => new Map(slugs.map(slug => [slug, readFavoriteCard(slug)])), [slugs]);
  const pending = useMemo(() => slugs.filter(slug => {
    const preview = cached.get(slug);
    return !loaded.has(slug) && (!preview || Date.now() - preview.savedAt > FAVORITE_CARD_MAX_AGE);
  }), [slugs, loaded, cached]);

  useEffect(() => {
    if (!pending.length) return;
    const controller = new AbortController();
    setError(false);
    loadFavorites(pending, controller.signal)
      .then(products => {
        if (controller.signal.aborted) return;
        const received = new Map(products.map(product => [product.slug, product]));
        const freshCards = pending.map(slug => {
          const product = received.get(slug) ?? null;
          if (product) saveFavoriteCard(product);
          else forgetFavoriteCard(slug);
          return [slug, product] as const;
        });
        setLoaded(previous => new Map([...previous, ...freshCards]));
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [pending, attempt]);

  const loading = !ready || pending.some(slug => !cached.get(slug));
  const favorites = slugs.flatMap(slug => {
    const product = loaded.has(slug) ? loaded.get(slug) : cached.get(slug)?.product;
    return product ? [product] : [];
  });

  return (
    <main className="storefront storefront-page store-catalog-studio store-collection-studio store-favorites-studio">
      <div className="storefront-shell">
        <SiteHeader />
        <section className="studio-collection-section">
          <CollectionHeader title="Избранное" count={loading ? undefined : favorites.length} subtitle="Сохраняйте понравившиеся модели и возвращайтесь к ним в любое время." />
          {favorites.length > 0 && (
            <div className="store-catalog-grid studio-collection-grid mt-8">
              {favorites.map(product => (
                <div className="studio-favorite-item" key={product.slug}>
                  <StudioCatalogCard product={product} favorite onToggleFavorite={() => toggle(product.slug)} />
                </div>
              ))}
            </div>
          )}
          {pending.length > 0 && error ? (
            <div className="studio-collection-state" role="alert">
              Не удалось загрузить сохранённые товары. <button className="store-text-link" type="button" onClick={() => setAttempt(value => value + 1)}>Повторить</button>
            </div>
          ) : loading ? (
            <div className="studio-collection-state" role="status">Загружаем товары…</div>
          ) : favorites.length === 0 ? <CollectionEmpty kind="favorites" /> : null}
        </section>
        <SiteFooter />
      </div>
    </main>
  );
}
