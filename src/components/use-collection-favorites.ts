"use client";
import { useEffect, useState } from "react";

function readSlugs(): string[] | null {
  try {
    const value=JSON.parse(localStorage.getItem("netizen-favorite-slugs")||"[]");
    return Array.isArray(value)?Array.from(new Set(value.filter((slug):slug is string=>typeof slug==="string"&&Boolean(slug)))):[];
  } catch { return null; }
}

export function useCollectionFavorites() {
  const [slugs,setSlugs]=useState<string[]>([]);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const sync=()=>{const saved=readSlugs();if(saved)setSlugs(saved)};
    sync();
    setReady(true);
    window.addEventListener("netizen-favorites-updated",sync);
    window.addEventListener("storage",sync);
    return()=>{window.removeEventListener("netizen-favorites-updated",sync);window.removeEventListener("storage",sync)};
  },[]);
  function toggle(slug:string) {
    const current=readSlugs()??slugs;
    const next=current.includes(slug)?current.filter(value=>value!==slug):[...current,slug];
    setSlugs(next);
    try {
      localStorage.setItem("netizen-favorite-slugs",JSON.stringify(next));
      localStorage.setItem("netizen-favorites-count",String(next.length));
      window.dispatchEvent(new Event("netizen-favorites-updated"));
    } catch { /* The session remains usable when storage is disabled. */ }
  }
  return {slugs,toggle,ready};
}
