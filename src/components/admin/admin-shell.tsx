"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { StoreIcon } from "@/components/store-icon";
import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { allowedAdminNavigation, searchAdminNavigation, type AdminNavigationItem } from "@/lib/admin-navigation";
import type { AdminRole } from "@/lib/auth";

const roleNames: Record<AdminRole, string> = {
  owner: "Владелец", admin: "Администратор", manager: "Менеджер", content: "Контент", support: "Поддержка",
};

function Navigation({ items, current, onNavigate }: { items: AdminNavigationItem[]; current?: string; onNavigate?: () => void }) {
  return (
    <nav className="admin-global-nav" aria-label="Разделы админки">
      {[...new Set(items.map(item => item.group))].map(group => (
        <div className="admin-nav-group" key={group}>
          <p>{group}</p>
          {items.filter(item => item.group === group).map(item => (
            <Link key={item.href} href={item.href} aria-current={current === item.href ? "page" : undefined} onClick={onNavigate}>
              <StoreIcon name={item.icon} /><span>{item.title}</span>
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({ children, name, roles }: { children: ReactNode; name: string; roles: AdminRole[] }) {
  const pathname = usePathname();
  const [dialogMode, setDialogMode] = useState<"menu" | "search">("search");
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const links = allowedAdminNavigation(roles);
  const current = links.find(item => pathname === item.href || (item.href !== "/nz-console" && pathname.startsWith(item.href + "/")));
  const matches = searchAdminNavigation(links, query);

  useEffect(() => {
    try { setDark(localStorage.getItem("netizen-admin-theme") === "dark"); } catch {}
  }, []);

  const openDialog = useCallback((mode: "menu" | "search") => {
    if (!dialog.current?.open) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.current?.showModal();
    }
    setDialogMode(mode);
    setQuery("");
    requestAnimationFrame(() => mode === "search" ? search.current?.focus() : dialog.current?.querySelector<HTMLElement>(".admin-dialog-close")?.focus());
  }, []);

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openDialog("search");
      }
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [openDialog]);

  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  function toggleTheme() {
    setDark(value => {
      try { localStorage.setItem("netizen-admin-theme", value ? "light" : "dark"); } catch {}
      return !value;
    });
  }

  function focusSearchResult(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && matches.length) {
      event.preventDefault();
      dialog.current?.querySelector<HTMLAnchorElement>(".admin-finder-result")?.focus();
    }
  }

  return (
    <div className="admin-app" data-admin-theme={dark ? "dark" : "light"}>
      <a className="admin-skip-link" href="#admin-content">К содержимому</a>
      <aside className="admin-sidebar" aria-label="Панель управления">
        <Link className="admin-wordmark" href="/nz-console" aria-label="Satin, обзор магазина">
          <span className="admin-symbol" aria-hidden="true">S</span><strong>Satin <small>Админка магазина</small></strong>
        </Link>
        <button className="admin-sidebar-search" type="button" onClick={() => openDialog("search")} aria-haspopup="dialog">
          <StoreIcon name="search" /><span>Найти раздел</span><kbd>Ctrl K</kbd>
        </button>
        <Navigation items={links} current={current?.href} />
        <div className="admin-sidebar-bottom">
          <Link href="/" target="_blank" rel="noopener noreferrer"><StoreIcon name="external" />Открыть витрину</Link>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <button type="button" className="admin-icon-button admin-mobile-toggle" aria-label="Открыть меню" aria-haspopup="dialog" onClick={() => openDialog("menu")}><StoreIcon name="menu" /></button>
            {current?.href !== "/nz-console" && <><Link href="/nz-console" className="admin-home-crumb">Обзор</Link><StoreIcon name="chevron" className="admin-breadcrumb-slash" /></>}
            <strong>{current?.title ?? "Админка"}</strong>
          </div>
          <div className="admin-topbar-actions">
            <button type="button" className="admin-icon-button admin-topbar-search" aria-label="Найти раздел" title="Найти раздел" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k" onClick={() => openDialog("search")}><StoreIcon name="search" /></button>
            <button type="button" className="admin-icon-button" aria-label={dark ? "Включить светлую тему" : "Включить тёмную тему"} title={dark ? "Светлая тема" : "Тёмная тема"} onClick={toggleTheme}><StoreIcon name={dark ? "sun" : "moon"} /></button>
            <div className="admin-topbar-user"><span className="admin-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span><div className="admin-user-name"><strong>{name}</strong><small>{roleNames[roles[0] ?? "manager"]}</small></div></div>
            <AdminLogoutButton />
          </div>
        </header>
        <div className="admin-page-content" id="admin-content" tabIndex={-1}>{children}</div>
      </div>

      <dialog ref={dialog} className="admin-command-dialog" data-mode={dialogMode} aria-labelledby="admin-dialog-title" onClose={() => {
        if (opener.current?.isConnected && opener.current.getClientRects().length) opener.current.focus();
      }} onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
        <div className="admin-dialog-inner">
          <div className="admin-dialog-heading"><h2 id="admin-dialog-title">{dialogMode === "search" ? "Найти раздел" : "Разделы Satin"}</h2><button type="button" className="admin-icon-button admin-dialog-close" aria-label="Закрыть" onClick={() => dialog.current?.close()}><StoreIcon name="close" /></button></div>
          {dialogMode === "search" ? <>
            <label className="admin-finder-search"><StoreIcon name="search" /><input ref={search} value={query} onChange={event => setQuery(event.target.value)} onKeyDown={focusSearchResult} aria-label="Поиск по разделам" placeholder="Например, цены или отзывы" autoComplete="off" /></label>
            <div className="admin-finder-results">
              {matches.map(item => <Link className="admin-finder-result" key={item.href} href={item.href} onClick={() => dialog.current?.close()}><StoreIcon name={item.icon} /><span><strong>{item.title}</strong><small>{item.summary}</small></span><StoreIcon name="chevron" /></Link>)}
              {!matches.length && <p className="admin-empty" role="status">Ничего не найдено. Попробуйте другое слово.</p>}
            </div>
          </> : <>
            <button type="button" className="admin-secondary-button" onClick={() => openDialog("search")}><StoreIcon name="search" />Найти раздел</button>
            <Navigation items={links} current={current?.href} onNavigate={() => dialog.current?.close()} />
            <Link href="/" target="_blank" rel="noopener noreferrer" className="admin-secondary-button"><StoreIcon name="external" />Открыть витрину</Link>
          </>}
        </div>
      </dialog>
    </div>
  );
}
