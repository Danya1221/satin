"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ProductVisibilityButton } from "@/components/admin/product-visibility-button";
import { SortOrderInput } from "@/components/admin/sort-order-input";

type Status = "active" | "draft" | "hidden" | "out_of_stock";
type Product = { id:string; slug:string; name:string; brand:string; categorySlug:string; categoryName:string; status:Status; variantsCount:number; minPrice:number|null; stockTotal:number; sortOrder:number };
const statuses:Record<Status,string> = {active:"Активен",draft:"Черновик",hidden:"Скрыт",out_of_stock:"Нет в наличии"};
const inputClass = "h-10 min-w-0 rounded-lg border border-white/10 bg-[#0b1322] px-3 text-sm text-white outline-none focus:border-blue-500";
const pageSize = 25;
export function AdminProductList({products,initialQuery="",initialBrand="",initialCategory="",initialStatus=""}:{products:Product[];initialQuery?:string;initialBrand?:string;initialCategory?:string;initialStatus?:string}) {
 const [query,setQuery]=useState(initialQuery);
 const [brand,setBrand]=useState(initialBrand==="all"?"":initialBrand);
 const [category,setCategory]=useState(initialCategory==="all"?"":initialCategory);
 const [status,setStatus]=useState(initialStatus==="all"?"":initialStatus);
 const [page,setPage]=useState(1);
 const [showOrder,setShowOrder]=useState(false);
 const brands=useMemo(()=>Array.from(new Set(products.map(p=>p.brand).filter(Boolean))).sort((a,b)=>a.localeCompare(b,"ru")), [products]);
 const categories=useMemo(()=>Array.from(new Map(products.map(p=>[p.categorySlug,p.categoryName]))).sort((a,b)=>a[1].localeCompare(b[1],"ru")),[products]);
 const filtered=useMemo(()=>{const q=query.trim().toLowerCase();return products.filter(p=>(!q||[p.name,p.brand,p.slug,p.categoryName].join(" ").toLowerCase().includes(q))&&(!brand||p.brand===brand)&&(!category||p.categorySlug===category)&&(!status||p.status===status));},[products,query,brand,category,status]);
 const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize)); const currentPage=Math.min(page,totalPages);
 const shown=filtered.slice((currentPage-1)*pageSize,currentPage*pageSize);
 const activeCount=products.filter(p=>p.status==="active").length;
 const reset=()=>{setQuery("");setBrand("");setCategory("");setStatus("");setPage(1);};
 return <div className="mt-5 space-y-4">
  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/60"><span>Моделей: <b className="text-white">{products.length}</b></span><span>Активных: <b className="text-white">{activeCount}</b></span><span>Позиций: <b className="text-white">{products.reduce((sum,p)=>sum+p.variantsCount,0)}</b></span></div>
  <div className="flex flex-wrap items-center gap-2"><input aria-label="Поиск товара" placeholder="Поиск по названию или бренду" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} className={inputClass+" flex-1 min-w-[180px]"}/><select aria-label="Бренд" value={brand} onChange={e=>{setBrand(e.target.value);setPage(1);}} className={inputClass}><option value="">Все бренды</option>{brands.map(x=><option key={x}>{x}</option>)}</select><select aria-label="Категория" value={category} onChange={e=>{setCategory(e.target.value);setPage(1);}} className={inputClass}><option value="">Все категории</option>{categories.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><select aria-label="Статус" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}} className={inputClass}><option value="">Все статусы</option>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><button type="button" onClick={reset} className="px-2 py-2 text-sm text-white/50 hover:text-white">Сбросить</button></div>
  <div className="flex items-center justify-between text-xs text-white/50"><span>Найдено: {filtered.length}</span><button type="button" onClick={()=>setShowOrder(v=>!v)} className="hover:text-white">{showOrder?"Скрыть порядок":"Настроить порядок"}</button></div>
  <div className="overflow-hidden rounded-xl border border-white/10">
   <div className="hidden gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-white/50 lg:grid lg:grid-cols-[minmax(230px,1fr)_110px_125px_110px_120px_240px]"><span>Модель</span><span>Варианты</span><span>Цена от</span><span>В наличии</span><span>Статус</span><span className="text-right">Действия</span></div>
   {shown.map(p=><div key={p.id} className="grid gap-3 border-b border-white/10 px-4 py-3 last:border-0 hover:bg-white/[0.025] lg:grid-cols-[minmax(230px,1fr)_110px_125px_110px_120px_240px] lg:items-center">
    <div className="min-w-0"><Link prefetch={false} href={"/nz-console/products/"+encodeURIComponent(p.slug)} className="font-semibold hover:text-blue-400">{p.name}</Link><div className="mt-1 truncate text-xs text-white/45">{p.brand} · {p.categoryName}</div>{showOrder&&<div className="mt-2 flex items-center gap-2 text-xs"><span>Порядок</span><SortOrderInput id={p.id} value={p.sortOrder} apiPath="/api/admin/products" extraBody={{action:"set-sort-order"}}/></div>}</div>
    <Link prefetch={false} href={"/nz-console/positions?productId="+encodeURIComponent(p.id)} className="text-sm text-blue-400 hover:underline">{p.variantsCount} SKU <span className="lg:hidden">· позиции</span></Link>
    <div className="text-sm">{p.minPrice===null?"По запросу":p.minPrice.toLocaleString("ru-RU")+" ₽"}</div><div className="text-sm text-white/65">{p.stockTotal} шт.</div>
    <div className={`text-xs ${p.status==="active"?"text-green-400":p.status==="draft"?"text-amber-400":"text-white/50"}`}>{statuses[p.status]}</div>
    <div className="flex flex-wrap items-center gap-2 lg:justify-end"><Link prefetch={false} href={"/nz-console/products/"+encodeURIComponent(p.slug)} className="rounded-lg border border-white/10 px-3 py-2 text-sm hover:border-blue-500">Изменить</Link><ProductVisibilityButton productId={p.id} currentStatus={p.status}/></div>
   </div>)}
   {!shown.length&&<div className="p-8 text-center text-sm text-white/50">Товары не найдены</div>}
  </div>
  {totalPages>1&&<div className="flex items-center justify-center gap-4 py-3 text-sm"><button type="button" disabled={currentPage<=1} onClick={()=>setPage(currentPage-1)} className="rounded-lg border border-white/10 px-4 py-2 disabled:opacity-30">Назад</button><span>{currentPage} / {totalPages}</span><button type="button" disabled={currentPage>=totalPages} onClick={()=>setPage(currentPage+1)} className="rounded-lg border border-white/10 px-4 py-2 disabled:opacity-30">Далее</button></div>}
 </div>;
}
