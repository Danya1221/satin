"use client";
import { useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HomeModule, type HomePayload } from "@/app/home-client";
import { usePageContent } from "@/components/page-content";
import { ArrivalShowcase, CollectionEmpty, CollectionHeader } from "@/components/collection-studio";
import { useCollectionFavorites } from "@/components/use-collection-favorites";

const PAGE_SIZE = 12;

export function NewArrivalsClient({ initialData }: { initialData?: HomePayload }) {
  const content=usePageContent("new", initialData);
  const [visibleCount,setVisibleCount]=useState(PAGE_SIZE);
  const {slugs,toggle}=useCollectionFavorites();
  const arrivals=(content.data?.products??[]).filter(product=>product.isNew&&product.slug!=="catalog");
  const showArrivals=content.visible("new-arrivals");
  return <main className="storefront storefront-page store-catalog-studio store-collection-studio store-arrivals-studio">
    <div className="storefront-shell">
      <SiteHeader/>
      <section className="studio-collection-section">
        <CollectionHeader title={content.text("new-arrivals","title","Новинки")||"Новинки"} count={content.data&&showArrivals?arrivals.length:undefined} subtitle={content.text("new-arrivals","subtitle","Техника, которая только появилась")}/>
        {content.data?<>{content.data.pageBlocks?.filter(block=>block.enabled).sort((a,b)=>a.sortOrder-b.sortOrder).map(block=>block.type==="new-arrivals"?
          arrivals.length>0&&<ArrivalShowcase key={block.id} arrivals={arrivals.slice(0,visibleCount)} favoriteSlugs={slugs} onToggleFavorite={toggle}/>:
          <HomeModule key={block.id} block={block} data={content.data!}/> )}
          {showArrivals&&arrivals.length>visibleCount&&<div className="studio-collection-more store-section"><button className="store-button" type="button" onClick={()=>setVisibleCount(n=>n+PAGE_SIZE)}>Показать ещё · осталось {arrivals.length-visibleCount}</button></div>}
          {showArrivals&&arrivals.length===0&&<CollectionEmpty kind="new"/>}
        </>:content.failed?<div className="studio-collection-state" role="alert">Не удалось загрузить страницу. <button className="store-text-link" type="button" onClick={content.retry}>Повторить</button></div>:<div className="studio-collection-state" role="status">Загружаем новые поступления…</div>}
      </section>
      <SiteFooter/>
    </div>
  </main>;
}
