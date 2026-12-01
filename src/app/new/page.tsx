"use client";
import { useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HomeModule } from "@/app/home-client";
import { usePageContent } from "@/components/page-content";
import { ArrivalShowcase, CollectionEmpty, CollectionHeader } from "@/components/collection-studio";
import { useCollectionFavorites } from "@/components/use-collection-favorites";

export default function NewPage() {
  const content=usePageContent("new");
  const [visibleCount,setVisibleCount]=useState(24);
  const {slugs,toggle}=useCollectionFavorites();
  const arrivals=(content.data?.products??[]).filter(product=>product.isNew&&product.slug!=="catalog");
  const showArrivals=content.visible("new-arrivals");
  return <main className="storefront storefront-page store-catalog-studio store-collection-studio store-arrivals-studio">
    <div className="storefront-shell">
      <SiteHeader/>
      <section className="studio-collection-section">
        <CollectionHeader title={content.text("new-arrivals","title","Новинки")||"Новинки"} count={content.data&&showArrivals?arrivals.length:undefined} subtitle={content.text("new-arrivals","subtitle","Техника, которая только появилась")}/>
        <div className="store-document store-section studio-collection-mobile-only"><span className="store-eyebrow">Свежий взгляд на привычное</span><h1>Новые поступления</h1></div>
        {content.data?<>{content.data.pageBlocks?.filter(block=>block.enabled).sort((a,b)=>a.sortOrder-b.sortOrder).map(block=>block.type==="new-arrivals"?
          <div key={block.id}>
            <div className="studio-collection-desktop-only">{arrivals.length>0&&<ArrivalShowcase arrivals={arrivals.slice(0,visibleCount)} favoriteSlugs={slugs} onToggleFavorite={toggle}/>}</div>
            <div className="studio-collection-mobile-only"><HomeModule block={{...block,settings:{...block.settings,limit:visibleCount,showButton:false}}} data={content.data!}/></div>
          </div>:<HomeModule key={block.id} block={block} data={content.data!}/>)}
          {showArrivals&&arrivals.length>visibleCount&&<div className="studio-collection-more store-section"><button className="store-button" type="button" onClick={()=>setVisibleCount(n=>n+24)}>Показать ещё · осталось {arrivals.length-visibleCount}</button></div>}
          {showArrivals&&arrivals.length===0&&<CollectionEmpty kind="new"/>}
        </>:content.failed?<div className="studio-collection-state" role="alert">Не удалось загрузить страницу. <button className="store-text-link" type="button" onClick={content.retry}>Повторить</button></div>:<div className="studio-collection-state" role="status">Загружаем новые поступления…</div>}
      </section>
      <SiteFooter/>
    </div>
  </main>;
}
