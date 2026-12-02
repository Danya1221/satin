"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ComponentProps } from "react";

type StoreMenuLinkProps = Omit<
  ComponentProps<typeof Link>,
  "href" | "prefetch" | "onNavigate" | "onMouseEnter" | "onMouseLeave" | "onFocus" | "onBlur"
> & {
  href: string;
  showPendingIndicator?: boolean;
  onCatalogNavigate?: (href: string) => boolean;
};

const prefetchOnView = new Set(["/new", "/favorites", "/help"]);
const prefetchOnIntent = new Set(["/catalog", "/faq"]);

function MenuLinkStatus() {
  const { pending } = useLinkStatus();
  return pending ? <i className="store-menu-link-pending" aria-hidden="true" /> : null;
}

export function StoreMenuLink({ href, onCatalogNavigate, showPendingIndicator = true, children, ...props }: StoreMenuLinkProps) {
  const router = useRouter();
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localCatalog = Boolean(onCatalogNavigate && (href === "/catalog" || href.startsWith("/catalog/")));
  const warmOnIntent = !localCatalog && (prefetchOnIntent.has(href) || href.startsWith("/catalog/"));

  function cancelWarmup() {
    if (hoverTimer.current === null) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }

  useEffect(() => () => {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
  }, []);

  function warmLink(delay: number) {
    if (!warmOnIntent || props["aria-current"] === "page") return;
    cancelWarmup();
    hoverTimer.current = setTimeout(() => {
      hoverTimer.current = null;
      router.prefetch(href);
    }, delay);
  }

  return (
    <Link
      {...props}
      href={href}
      prefetch={prefetchOnView.has(href) && props["aria-current"] !== "page"}
      onMouseEnter={() => warmLink(120)}
      onMouseLeave={cancelWarmup}
      onFocus={() => warmLink(0)}
      onBlur={cancelWarmup}
      onNavigate={event => {
        cancelWarmup();
        if (localCatalog && onCatalogNavigate?.(href)) event.preventDefault();
      }}
    >
      {children}
      {showPendingIndicator && <MenuLinkStatus />}
    </Link>
  );
}
