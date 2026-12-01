"use client";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import type { StoreProduct } from "@/components/store-product-card";
import { StudioCatalogCard } from "@/components/catalog-studio";
import { CollectionHeader, CollectionEmpty } from "@/components/collection-studio";
import { useCollectionFavorites } from "@/components/use-collection-favorites";

export default function FavoritesPage() {
  const [products,setProducts]=useState<StoreProduct[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const {slugs,toggle}=useCollectionFavorites();
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError(false);
    fetch("/api/collection-products",{cache:"no-store",signal:controller.signal})
      .then(async r=>{if(!r.ok)throw new Error();return r.json()})
      .then(data=>{if(!controller.signal.aborted)setProducts(Array.isArray(data.products)?data.products:[])})
      .catch(()=>{if(!controller.signal.aborted)setError(true)})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
    return()=>controller.abort();
  },[attempt]);
  const favorites=products.filter(product=>slugs.includes(product.slug));
  return <main className="storefront storefront-page store-catalog-studio store-collection-studio store-favorites-studio">
    <div className="storefront-shell">
      <SiteHeader/>
      <section className="studio-collection-section">
        <CollectionHeader title="Избранное" count={loading||error?undefined:favorites.length} subtitle="Сохраняйте понравившиеся модели и возвращайтесь к ним в любое время."/>
        <div className="store-document store-section studio-collection-mobile-only"><span className="store-eyebrow">Ваш выбор</span><h1>Избранное</h1><p>Модели, к которым хочется вернуться. Сохранённые на этом устройстве товары доступны без входа.</p></div>
        {loading?<div className="studio-collection-state" role="status">Загружаем товары…</div>:error?<div className="studio-collection-state" role="alert">Не удалось загрузить каталог. <button className="store-text-link" type="button" onClick={()=>setAttempt(value=>value+1)}>Повторить</button></div>:favorites.length?
          <div className="store-catalog-grid studio-collection-grid mt-8">{favorites.map(product=><div className="studio-favorite-item" key={product.slug}><StudioCatalogCard product={product} favorite onToggleFavorite={()=>toggle(product.slug)}/><button type="button" className="studio-collection-mobile-only store-text-link mt-4" onClick={()=>toggle(product.slug)}>Убрать из избранного</button></div>)}</div>:
          <CollectionEmpty kind="favorites"/>}
      </section>
      <SiteFooter/>
    </div>
  </main>;
}
