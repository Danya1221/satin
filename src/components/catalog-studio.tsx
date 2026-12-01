"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CategoryGlyph } from "@/components/category-glyph";
import { categoryArtwork } from "@/lib/category-artwork";
import { StoreIcon } from "@/components/store-icon";
import { StoreProductCard, type StoreProduct } from "@/components/store-product-card";

type RailCategory = { id: string; slug: string; name: string; image?: string };

function CategoryRailArt({category}: {category: RailCategory}) {
  const builtIn = categoryArtwork(category.slug || category.id);
  const preferred = category.image || builtIn;
  const [failedSource, setFailedSource] = useState("");
  const [failedFallback, setFailedFallback] = useState("");
  const src = preferred && failedSource !== preferred ? preferred : builtIn && failedFallback !== builtIn && builtIn !== preferred ? builtIn : "";
  return src ? <img src={src} alt="" draggable={false} loading="lazy" decoding="async" onError={()=>src===preferred?setFailedSource(src):setFailedFallback(src)}/> :
    <span className="studio-rail-glyph"><CategoryGlyph slug={category.slug || category.id}/></span>;
}

export function CatalogCategoryRail({categories,selectedId,onSelect}:{categories:RailCategory[];selectedId:string|null;onSelect:(id:string|null)=>void}) {
  const railRef = useRef<HTMLDivElement>(null);
  const [scrollState,setScrollState] = useState({before:false,after:false});
  function updateScroll(){
    const rail=railRef.current;
    if(rail) setScrollState({before:rail.scrollLeft>2,after:rail.scrollLeft+rail.clientWidth<rail.scrollWidth-2});
  }
  useEffect(()=>{
    const rail=railRef.current;
    if(!rail)return;
    const observer=new ResizeObserver(updateScroll);
    observer.observe(rail);updateScroll();
    return()=>observer.disconnect();
  },[categories.length]);
  useEffect(()=>{
    const rail=railRef.current;
    const selected=rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if(rail&&selected){
      const box=selected.getBoundingClientRect(), viewport=rail.getBoundingClientRect();
      if(box.left<viewport.left)rail.scrollLeft+=box.left-viewport.left;
      if(box.right>viewport.right)rail.scrollLeft+=box.right-viewport.right;
    }
    updateScroll();
  },[selectedId,categories.length]);
  function scrollRail(direction:number){
    const rail=railRef.current;
    rail?.scrollBy({left:direction*Math.max(160,rail.clientWidth*.78),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  }
  return <section className="studio-catalog-directory" aria-label="Категории товаров">
    <div className="studio-catalog-rail-head"><div className="studio-catalog-rail-label">Выберите направление</div><div className="studio-catalog-rail-controls">
      {selectedId&&<button type="button" className="studio-rail-all" onClick={()=>onSelect(null)}>Все категории</button>}
      <button type="button" aria-label="Предыдущие категории" disabled={!scrollState.before} onClick={()=>scrollRail(-1)}><StoreIcon name="back"/></button>
      <button type="button" aria-label="Следующие категории" disabled={!scrollState.after} onClick={()=>scrollRail(1)}><StoreIcon name="arrow"/></button>
    </div></div>
    <div className="studio-catalog-rail" ref={railRef} onScroll={updateScroll}>
      {categories.map(category=><button type="button" key={category.id} aria-pressed={category.id===selectedId} className="studio-catalog-rail-card" onClick={()=>onSelect(category.id)}>
        <CategoryRailArt category={category}/><span className="studio-rail-label">{category.name}</span>
      </button>)}
    </div>
  </section>;
}

type DesktopFilterOption = {value:string;label:string;color?:string;disabled?:boolean};
export type DesktopFilterGroup = {id:string;label:string;selected:string|null;options:DesktopFilterOption[];onSelect:(value:string|null)=>void};

function FilterAccordion({group}:{group:DesktopFilterGroup}){
  if(!group.options.length)return null;
  const selectedLabel=group.options.find(option=>option.value===group.selected)?.label;
  const isSwatch=group.id==="color";
  const isChip=group.id==="memory"||group.id==="sim";
  return <details className="studio-catalog-filter-group" open={group.selected?true:undefined}>
    <summary><span>{group.label}{selectedLabel&&<small>{selectedLabel}</small>}</span><span className="studio-filter-chevron" aria-hidden="true"/></summary>
    <div className={`studio-filter-options ${isSwatch?"studio-filter-swatches":isChip?"studio-filter-chips":"studio-filter-list"}`}>
      {group.options.map(option=>{
        const active=group.selected===option.value;
        return <button type="button" key={option.value} disabled={Boolean(option.disabled&&!active)} aria-pressed={active} title={option.label} onClick={()=>group.onSelect(active?null:option.value)}>
          {isSwatch?<span className="studio-filter-swatch" style={{backgroundColor:/^#[0-9a-f]{3,8}$/i.test(option.color||"")?option.color:"#888"}}/>:!isChip?<span className="studio-filter-check">{active&&<StoreIcon name="check"/>}</span>:null}
          <span>{option.label}</span>
        </button>;
      })}
    </div>
  </details>;
}
export function DesktopCatalogFilters({groups,priceFrom,priceTo,onPriceFrom,onPriceTo,onReset}:{groups:DesktopFilterGroup[];priceFrom:string;priceTo:string;onPriceFrom:(value:string)=>void;onPriceTo:(value:string)=>void;onReset:()=>void}){
  return <section className="studio-catalog-sidebar-filters" aria-label="Фильтры каталога">
    <div className="studio-filter-heading"><strong>Фильтры</strong><button type="button" onClick={onReset}>Сбросить</button></div>
    {groups.filter(group=>group.id==="brand").map(group=><FilterAccordion key={group.id} group={group}/>)}
    <details className="studio-catalog-filter-group" open={priceFrom||priceTo?true:undefined}>
      <summary><span>Цена{(priceFrom||priceTo)&&<small>{[priceFrom&&"от "+priceFrom,priceTo&&"до "+priceTo].filter(Boolean).join(" ")} ₽</small>}</span><span className="studio-filter-chevron" aria-hidden="true"/></summary>
      <div className="studio-catalog-price-inputs"><input aria-label="Минимальная цена" inputMode="numeric" placeholder="От, ₽" value={priceFrom} onChange={event=>onPriceFrom(event.target.value)}/><input aria-label="Максимальная цена" inputMode="numeric" placeholder="До, ₽" value={priceTo} onChange={event=>onPriceTo(event.target.value)}/></div>
    </details>
    {groups.filter(group=>group.id!=="brand").map(group=><FilterAccordion key={group.id} group={group}/>)}
  </section>;
}

export function StudioCatalogCard({product,href,favorite,onToggleFavorite}:{product:StoreProduct;href?:string;favorite:boolean;onToggleFavorite:()=>void}){
  const tone=product.colors?.find(color=>/^#[0-9a-f]{6}$/i.test(color))||"#a6a7b0";
  return <article className="studio-catalog-model" style={{"--catalog-tone":tone} as CSSProperties}>
    <StoreProductCard product={product} href={href}/>
    <button className="studio-catalog-favorite" type="button" aria-label={favorite?`Убрать ${product.name} из избранного`:`Добавить ${product.name} в избранное`} aria-pressed={favorite} onClick={onToggleFavorite}><StoreIcon name="heart"/></button>
  </article>;
}
