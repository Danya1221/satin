"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { CategoryGlyph } from "@/components/category-glyph";
import { categoryArtwork } from "@/lib/category-artwork";
import { StoreIcon } from "@/components/store-icon";
import { StoreProductCard, type StoreProduct } from "@/components/store-product-card";
import { categoryPath } from "@/lib/route-paths";
import { useCollectionFavorites } from "@/components/use-collection-favorites";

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
  const drag = useRef<{ pointerId: number; x: number; scrollLeft: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [scrollState, setScrollState] = useState({ before: false, after: false });

  function updateScroll() {
    const rail = railRef.current;
    if (!rail) return;
    const before = rail.scrollLeft > 2;
    const after = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 2;
    setScrollState(previous => previous.before === before && previous.after === after ? previous : { before, after });
  }

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const element = railRef.current;
      if (!element) return;
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1;
      const max = element.scrollWidth - element.clientWidth;
      const next = Math.max(0, Math.min(max, element.scrollLeft + event.deltaY * scale));
      if (Math.abs(next - element.scrollLeft) < 1) return;
      event.preventDefault();
      element.scrollLeft = next;
    }

    const observer = new ResizeObserver(updateScroll);
    observer.observe(rail);
    rail.addEventListener("wheel", wheel, { passive: false });
    updateScroll();
    return () => {
      observer.disconnect();
      rail.removeEventListener("wheel", wheel);
    };
  }, [categories.length]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const rail = event.currentTarget;
    if (rail.scrollWidth <= rail.clientWidth) return;
    drag.current = { pointerId: event.pointerId, x: event.clientX, scrollLeft: rail.scrollLeft };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const rail = event.currentTarget;
    const distance = event.clientX - start.x;
    if (!rail.hasPointerCapture(event.pointerId)) {
      if (Math.abs(distance) < 6) return;
      rail.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    rail.scrollLeft = start.scrollLeft - distance;
  }

  function endDrag() {
    drag.current = null;
    setDragging(false);
  }

  useEffect(()=>{
    const rail=railRef.current;
    const selected=rail?.querySelector<HTMLElement>('[aria-current="page"]');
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
      {selectedId&&<Link href="/catalog" className="studio-rail-all" onNavigate={event=>{event.preventDefault();onSelect(null);}}>Все категории</Link>}
      <button type="button" aria-label="Предыдущие категории" disabled={!scrollState.before} onClick={()=>scrollRail(-1)}><StoreIcon name="back"/></button>
      <button type="button" aria-label="Следующие категории" disabled={!scrollState.after} onClick={()=>scrollRail(1)}><StoreIcon name="arrow"/></button>
    </div></div>
    <div
      className="studio-catalog-rail"
      data-dragging={dragging}
      ref={railRef}
      onScroll={updateScroll}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onPointerLeave={event => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) endDrag();
      }}
    >
      {categories.map(category=><Link href={categoryPath(category.slug || category.id)} prefetch={false} draggable={false} key={category.id} aria-current={category.id===selectedId ? "page" : undefined} className="studio-catalog-rail-card" onNavigate={event=>{event.preventDefault();onSelect(category.id);}}>
        <span className="studio-rail-media"><CategoryRailArt category={category}/></span><span className="studio-rail-mobile-glyph"><CategoryGlyph slug={category.slug||category.id}/></span><span className="studio-rail-label">{category.name}</span>
      </Link>)}
    </div>
  </section>;
}

type DesktopFilterOption = {value:string;label:string;color?:string;disabled?:boolean};
export type DesktopFilterGroup = {id:string;label:string;selected:string|null;options:DesktopFilterOption[];onSelect:(value:string|null)=>void};

export function catalogResultLabel(count: number) {
  const last = count % 10, lastTwo = count % 100;
  return `${count} ${last === 1 && lastTwo !== 11 ? "модель" : last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14) ? "модели" : "моделей"}`;
}

function memorySizeInGb(label: string) {
  const match = label.trim().match(/^(\d+(?:[.,]\d+)?)\s*(ТБ|TB|ГБ|GB|МБ|MB)$/i);
  if (!match) return Infinity;
  const unit = match[2].toUpperCase();
  return Number(match[1].replace(",", ".")) * (/^(ТБ|TB)$/.test(unit) ? 1024 : /^(МБ|MB)$/.test(unit) ? 1/1024 : 1);
}

function FilterAccordion({group}:{group:DesktopFilterGroup}){
  const [open, setOpen] = useState(Boolean(group.selected) || group.id === "memory");
  if(!group.options.length)return null;
  const selectedLabel=group.options.find(option=>option.value===group.selected)?.label;
  const isSwatch=group.id==="color";
  const isChip=group.id==="memory"||group.id==="sim";
  const options=group.id==="memory" ? [...group.options].sort((a,b)=>memorySizeInGb(a.label)-memorySizeInGb(b.label)||a.label.localeCompare(b.label,"ru",{numeric:true})) : group.options;
  return <details className="studio-catalog-filter-group" data-selected={Boolean(group.selected)} open={open} onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary><span>{group.label}{selectedLabel&&<small>{selectedLabel}</small>}</span><span className="studio-filter-chevron" aria-hidden="true"/></summary>
    <div className={`studio-filter-options ${isSwatch?"studio-filter-swatches":isChip?"studio-filter-chips":"studio-filter-list"}`}>
      {options.map(option=>{
        const active=group.selected===option.value;
        return <button type="button" key={option.value} disabled={Boolean(option.disabled&&!active)} aria-pressed={active} title={option.label} onClick={()=>group.onSelect(active?null:option.value)}>
          {isSwatch?<span className="studio-filter-swatch" style={{backgroundColor:/^#[0-9a-f]{3,8}$/i.test(option.color||"")?option.color:"#888"}}/>:!isChip?<span className="studio-filter-check">{active&&<StoreIcon name="check"/>}</span>:null}
          <span>{option.label}</span>
          {isSwatch&&active&&<StoreIcon name="check" className="studio-swatch-check"/>}
        </button>;
      })}
    </div>
  </details>;
}
export function DesktopCatalogFilters({groups,priceFrom,priceTo,onPriceFrom,onPriceTo,onReset,onClose,resultCount,activeCount}:{groups:DesktopFilterGroup[];priceFrom:string;priceTo:string;onPriceFrom:(value:string)=>void;onPriceTo:(value:string)=>void;onReset:()=>void;onClose:()=>void;resultCount:number;activeCount:number}){
  const [priceOpen,setPriceOpen]=useState(Boolean(priceFrom||priceTo));
  return <section id="desktop-catalog-filters" className="studio-catalog-sidebar-filters" aria-label="Фильтры каталога">
    <div className="studio-filter-heading">
      <span className="studio-filter-heading-icon"><StoreIcon name="filter"/></span>
      <div><h2>Фильтры</h2><p>{activeCount ? `Выбрано: ${activeCount}` : "Уточнить подборку"}</p></div>
      <button className="studio-filter-close" type="button" aria-label="Закрыть фильтры" onClick={onClose}><StoreIcon name="close"/></button>
    </div>
    <div className="studio-filter-stack">
      {groups.filter(group=>group.id==="brand").map(group=><FilterAccordion key={group.id} group={group}/>)}
      <details className="studio-catalog-filter-group" data-selected={Boolean(priceFrom||priceTo)} open={priceOpen} onToggle={event=>setPriceOpen(event.currentTarget.open)}>
        <summary><span>Цена{(priceFrom||priceTo)&&<small>{[priceFrom&&"от "+priceFrom,priceTo&&"до "+priceTo].filter(Boolean).join(" ")} ₽</small>}</span><span className="studio-filter-chevron" aria-hidden="true"/></summary>
        <div className="studio-catalog-price-inputs"><input aria-label="Минимальная цена" inputMode="numeric" placeholder="От, ₽" value={priceFrom} onChange={event=>onPriceFrom(event.target.value)}/><input aria-label="Максимальная цена" inputMode="numeric" placeholder="До, ₽" value={priceTo} onChange={event=>onPriceTo(event.target.value)}/></div>
      </details>
      {groups.filter(group=>group.id!=="brand").map(group=><FilterAccordion key={group.id} group={group}/>)}
    </div>
    <div className="studio-filter-actions">
      <button className="studio-filter-show" type="button" onClick={onClose}><span>{resultCount? `Показать ${catalogResultLabel(resultCount)}` : "Показать результаты"}</span><StoreIcon name="arrow"/></button>
      {activeCount>0&&<button className="studio-filter-reset" type="button" onClick={onReset}>Сбросить фильтры</button>}
    </div>
  </section>;
}

export function StudioCatalogCard({product,href,favorite,onToggleFavorite}:{product:StoreProduct;href?:string;favorite:boolean;onToggleFavorite:()=>void}){
  return <article className="studio-catalog-model">
    <StoreProductCard product={product} href={href}/>
    <button className="studio-catalog-favorite" type="button" aria-label={favorite?`Убрать ${product.name} из избранного`:`Добавить ${product.name} в избранное`} aria-pressed={favorite} onClick={onToggleFavorite}><StoreIcon name="heart"/></button>
  </article>;
}

export function BrandProductGrid({ products }: { products: StoreProduct[] }) {
  const { slugs, toggle } = useCollectionFavorites();
  return <div className="store-catalog-grid">
    {products.map(product => <StudioCatalogCard key={product.slug} product={product}
      favorite={slugs.includes(product.slug)} onToggleFavorite={() => toggle(product.slug, product)} />)}
  </div>;
}
