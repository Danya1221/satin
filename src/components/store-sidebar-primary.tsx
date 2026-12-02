"use client";

import { useLinkStatus } from "next/link";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { StoreIcon, type StoreIconName } from "@/components/store-icon";
import { StoreMenuLink } from "@/components/store-menu-link";

export const storePrimarySections: { href: string; label: string; icon: StoreIconName }[] = [
  { href: "/catalog", label: "Каталог", icon: "grid" },
  { href: "/new", label: "Новинки", icon: "sparkles" },
  { href: "/favorites", label: "Избранное", icon: "heart" },
  { href: "/help", label: "Подбор техники", icon: "help" },
];

function PendingSection({ index, report }: { index: number; report: (index: number, pending: boolean) => void }) {
  const { pending } = useLinkStatus();
  const previous = useRef(false);

  useLayoutEffect(() => {
    if (previous.current === pending) return;
    previous.current = pending;
    report(index, pending);
  }, [index, pending, report]);

  return null;
}

export function StoreSidebarPrimary({ pathname, onCatalogNavigate }: {
  pathname: string;
  onCatalogNavigate?: (href: string) => boolean;
}) {
  const index = pathname === "/" ? 0 : storePrimarySections.findIndex(({ href }) =>
    pathname === href || pathname.startsWith(href + "/")
  );
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const active = pendingIndex ?? index;
  const report = useCallback((next: number, pending: boolean) => {
    setPendingIndex(current => pending ? next : current === next ? null : current);
  }, []);

  useLayoutEffect(() => {
    if (active >= 0) {
      // The root keeps the transition running when Next replaces the page header.
      const root = document.documentElement;
      root.style.setProperty("--studio-sidebar-row", String(active));
      if (!root.hasAttribute("data-sidebar-motion")) {
        getComputedStyle(root).getPropertyValue("--studio-sidebar-row");
        root.setAttribute("data-sidebar-motion", "");
      }
    }
    setReady(true);
  }, [active]);

  return (
    <nav aria-label="Основное меню" className="studio-sidebar-primary" data-highlight-ready={ready}>
      <i className="studio-sidebar-highlight" aria-hidden="true" hidden={active < 0} />
      {storePrimarySections.map(({ href, label, icon }, row) => (
        <StoreMenuLink
          key={href}
          href={href}
          aria-label={label}
          title={label}
          aria-current={row === index ? "page" : undefined}
          data-catalog={row === 0}
          data-highlighted={row === active}
          showPendingIndicator={false}
          onCatalogNavigate={onCatalogNavigate}
        >
          <StoreIcon name={icon} />
          <span>{label}</span>
          {row === 0 && <StoreIcon className="studio-sidebar-arrow" name="arrow" />}
          <PendingSection index={row} report={report} />
        </StoreMenuLink>
      ))}
    </nav>
  );
}
