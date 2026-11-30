"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export type HeaderCategory = { id: string; name: string; slug?: string; href?: string };
const NavigationContext = createContext<HeaderCategory[] | null>(null);

/** A single category list, owned by the root layout rather than individual headers. */
export function StoreNavigationProvider({ initialCategories, children }: { initialCategories: HeaderCategory[] | null; children: ReactNode }) {
  const [categories, setCategories] = useState(initialCategories);
  const pathname = usePathname();
  useEffect(() => {
    if (initialCategories !== null) setCategories(initialCategories);
  }, [initialCategories]);

  useEffect(() => {
    // Never clear the current list while refreshing. A successful response may
    // legitimately contain zero categories, while a failed response preserves it.
    let controller: AbortController | undefined;
    function refresh() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      fetch("/api/categories?navigation=1", { cache: "no-store", signal: request.signal })
        .then(async response => response.ok ? response.json() : null)
        .then(data => {
          if (!request.signal.aborted && Array.isArray(data?.categories)) setCategories(data.categories);
        })
        .catch(() => undefined);
    }
    function storage(event: StorageEvent) { if (event.key === "store-settings-updated") refresh(); }
    refresh();
    window.addEventListener("store-settings-updated", refresh);
    window.addEventListener("storage", storage);
    return () => { controller?.abort(); window.removeEventListener("store-settings-updated", refresh); window.removeEventListener("storage", storage); };
  }, [pathname]);
  return <NavigationContext.Provider value={categories}>{children}</NavigationContext.Provider>;
}

export function useStoreNavigation() { return useContext(NavigationContext); }
