"use client";

import { useCallback, useRef } from "react";

/** Reserve the actual dock size, including wrapped labels and safe-area space. */
export function useDockHeight<T extends HTMLElement>(property: string) {
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((element: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!element) {
      document.documentElement.style.removeProperty(property);
      return;
    }
    const update = () => document.documentElement.style.setProperty(property, `${Math.ceil(element.getBoundingClientRect().height)}px`);
    update();
    observer.current = new ResizeObserver(update);
    observer.current.observe(element);
  }, [property]);
  return ref;
}
