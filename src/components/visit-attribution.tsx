"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { attributeVisit, readOrderAttribution, type OrderAttribution } from "@/lib/order-attribution";

const storageKey = "satin-order-attribution";
let current: OrderAttribution | null = null;
let capturedDocument = false;

export function recordBrowserAttribution(): OrderAttribution {
  if (!current) {
    try { current = readOrderAttribution(JSON.parse(sessionStorage.getItem(storageKey) ?? "null")); } catch {}
  }
  const referrer = capturedDocument ? "" : document.referrer;
  const updated = attributeVisit(new URL(window.location.href), referrer, current);
  capturedDocument = true;
  if (updated !== current) {
    current = updated;
    try { sessionStorage.setItem(storageKey, JSON.stringify(updated)); } catch {}
  }
  return updated;
}

export function VisitAttribution() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname && !pathname.startsWith("/nz-console")) recordBrowserAttribution();
  }, [pathname]);
  return null;
}
