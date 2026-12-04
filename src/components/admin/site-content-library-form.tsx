"use client";

import Link from "next/link";
import { useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { ImageDropZone } from "@/components/admin/image-drop-zone";
import { StoreIcon } from "@/components/store-icon";
import type { SiteBanner, SiteBenefit, SiteContentLibrary } from "@/lib/site-content-library-db";

type LibraryTab = "banners" | "store" | "product";
type Props = {
  library: SiteContentLibrary;
  onChange: Dispatch<SetStateAction<SiteContentLibrary>>;
  dirtyIds: ReadonlyMap<string, number>;
  onDirty: (id: string) => void;
  onRemoveDraft: (id: string) => void;
  busy: boolean;
  onBusyChange: (value: boolean) => void;
};

const tabs: { key: LibraryTab; label: string }[] = [
  { key: "banners", label: "Баннеры" },
  { key: "store", label: "Преимущества на главной" },
  { key: "product", label: "Преимущества в карточке" },
];

const emptyBanner: Omit<SiteBanner, "id" | "createdAt" | "updatedAt"> = {
  adminTitle: "Новый баннер",
  label: "Промо",
  title: "Новый баннер",
  subtitle: "",
  description: "",
  buttonText: "Подробнее",
  buttonHref: "/catalog",
  secondaryButtonText: "Каталог",
  secondaryButtonHref: "/catalog",
  imageLight: "",
  imageDark: "",
  imageMobile: "",
  placement: "manual",
  tone: "blue",
  layout: "split",
  titleSize: "lg",
  textSize: "md",
  enabled: true,
  sortOrder: 100,
};

const emptyBenefit: Omit<SiteBenefit, "id" | "createdAt" | "updatedAt"> = {
  title: "Новое преимущество",
  description: "",
  icon: "✓",
  image: "",
  href: "",
  placement: "store",
  enabled: true,
  sortOrder: 100,
};

export function SiteContentLibraryForm({ library, onChange, dirtyIds, onDirty, onRemoveDraft, busy, onBusyChange }: Props) {
  const [tab, setTab] = useState<LibraryTab>("banners");
  const [selectedId, setSelectedId] = useState("");
  const [error, setError] = useState("");
  const inspector = useRef<HTMLElement>(null);
  const items = tab === "banners" ? library.banners : library.benefits.filter(item => item.placement === tab);
  const selected = items.find(item => item.id === selectedId) ?? items[0];

  function open(id: string) {
    setSelectedId(id);
    if (window.matchMedia("(max-width: 720px)").matches) {
      requestAnimationFrame(() => { inspector.current?.focus({ preventScroll: true }); inspector.current?.scrollIntoView({ block: "start" }); });
    }
  }

  function updateBanner(id: string, patch: Partial<SiteBanner>) {
    if (!library.banners.some(item => item.id === id)) return;
    onDirty(id);
    onChange(current => ({ ...current, banners: current.banners.map(item => item.id === id ? { ...item, ...patch } : item) }));
  }

  function updateBenefit(id: string, patch: Partial<SiteBenefit>) {
    if (!library.benefits.some(item => item.id === id)) return;
    onDirty(id);
    onChange(current => ({ ...current, benefits: current.benefits.map(item => item.id === id ? { ...item, ...patch } : item) }));
  }

  async function create() {
    onBusyChange(true);
    setError("");
    try {
      const isBanner = tab === "banners";
      const response = await fetch(isBanner ? "/api/admin/site-banners" : "/api/admin/site-benefits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isBanner ? { ...emptyBanner, enabled: false } : { ...emptyBenefit, enabled: false, placement: tab }),
      });
      if (!response.ok) throw new Error();
      const payload = await response.json() as { banner?: SiteBanner; benefit?: SiteBenefit };
      const banner = payload.banner;
      const benefit = payload.benefit;
      if (banner) {
        onChange(current => ({ ...current, banners: [...current.banners, { ...banner, enabled: true }] }));
        onDirty(banner.id);
        open(banner.id);
      } else if (benefit) {
        onChange(current => ({ ...current, benefits: [...current.benefits, { ...benefit, enabled: true }] }));
        onDirty(benefit.id);
        open(benefit.id);
      } else throw new Error();
    } catch {
      setError("Не удалось создать запись. Попробуйте ещё раз.");
    } finally {
      onBusyChange(false);
    }
  }

  async function remove(item: SiteBanner | SiteBenefit) {
    if (!window.confirm(`Удалить «${"adminTitle" in item ? item.adminTitle : item.title}»?`)) return;
    onBusyChange(true);
    setError("");
    const isBanner = "adminTitle" in item;
    try {
      const response = await fetch(`/api/admin/${isBanner ? "site-banners" : "site-benefits"}/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      onRemoveDraft(item.id);
      onChange(current => isBanner
        ? { ...current, banners: current.banners.filter(other => other.id !== item.id) }
        : { ...current, benefits: current.benefits.filter(other => other.id !== item.id) });
      setSelectedId("");
    } catch {
      setError("Не удалось удалить запись. Попробуйте ещё раз.");
    } finally {
      onBusyChange(false);
    }
  }

  return (
    <div className="content-studio-library">
      <div className="content-studio-library-nav">
        <nav className="content-studio-segments" aria-label="Библиотека">
          {tabs.map(item => <button key={item.key} type="button" aria-pressed={tab === item.key} onClick={() => { setTab(item.key); setSelectedId(""); setError(""); }}>{item.label}</button>)}
        </nav>
        <Link href="/nz-console/support-content" className="admin-secondary-button" target="_blank" rel="noopener noreferrer">Сервис и поддержка <StoreIcon name="external" /></Link>
      </div>
      {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
      <div className="content-studio-split">
        <aside className="content-studio-panel content-studio-sidebar">
          <div className="content-studio-panel-head"><h2>{tab === "banners" ? "Баннеры" : "Преимущества"}</h2><span className="content-studio-counter">{items.length}</span></div>
          <div className="content-studio-tools">
            <button type="button" className="admin-primary-button" disabled={busy} onClick={create}><StoreIcon name="plus" />{tab === "banners" ? "Создать баннер" : "Создать преимущество"}</button>
          </div>
          <div className="content-studio-list">
            {items.map(item => <button type="button" className="content-studio-row" key={item.id} aria-pressed={selected?.id === item.id} onClick={() => open(item.id)}>
              <StoreIcon name={tab === "banners" ? "sparkles" : "shield"} />
              <span><strong>{"adminTitle" in item ? item.adminTitle : item.title}</strong><small>{dirtyIds.has(item.id) ? "Есть изменения" : item.enabled ? "На сайте" : "Скрыто"}</small></span>
              <StoreIcon name="chevron" />
            </button>)}
            {!items.length && <p className="content-studio-empty">В этой группе пока нет записей.</p>}
          </div>
        </aside>
        <section className="content-studio-panel content-studio-inspector" ref={inspector} tabIndex={-1} aria-label="Настройки материала">
          {selected ? <>
            <div className="content-studio-inspector-head">
              <h2>{"adminTitle" in selected ? selected.adminTitle : selected.title}</h2>
              <span className="content-studio-state" data-dirty={dirtyIds.has(selected.id) || undefined}>{dirtyIds.has(selected.id) ? "Есть изменения" : "Сохранено"}</span>
            </div>
            {"adminTitle" in selected
              ? <BannerEditor key={selected.id} banner={selected} disabled={busy} updateBanner={updateBanner} deleteBanner={remove} />
              : <BenefitEditor key={selected.id} benefit={selected} disabled={busy} updateBenefit={updateBenefit} deleteBenefit={remove} />}
          </> : <p className="content-studio-empty">Добавьте материал или выберите его из списка.</p>}
        </section>
      </div>
    </div>
  );
}

function BannerEditor({ banner, disabled, updateBanner, deleteBanner }: { banner: SiteBanner; disabled: boolean; updateBanner: (id: string, patch: Partial<SiteBanner>) => void; deleteBanner: (banner: SiteBanner) => void }) {
  return (
    <div className="content-studio-fields">
      <div className="grid gap-4 md:grid-cols-2">
        <LibraryField label="Название в админке"><input value={banner.adminTitle} onChange={(event) => updateBanner(banner.id, { adminTitle: event.target.value })} className="admin-input" /></LibraryField>
        <LibraryField label="Метка"><input value={banner.label} onChange={(event) => updateBanner(banner.id, { label: event.target.value })} className="admin-input" /></LibraryField>
        <LibraryField label="Заголовок"><textarea value={banner.title} onChange={(event) => updateBanner(banner.id, { title: event.target.value })} className="admin-textarea min-h-[80px]" /></LibraryField>
        <LibraryField label="Подзаголовок"><input value={banner.subtitle} onChange={(event) => updateBanner(banner.id, { subtitle: event.target.value })} className="admin-input" /></LibraryField>
        <LibraryField label="Описание"><textarea value={banner.description} onChange={(event) => updateBanner(banner.id, { description: event.target.value })} className="admin-textarea min-h-[110px]" /></LibraryField>
        <LibraryField label="Текст кнопки 1 (пусто — без кнопки)"><input value={banner.buttonText} onChange={(event) => updateBanner(banner.id, { buttonText: event.target.value })} className="admin-input" /></LibraryField>
        <LibraryField label="Ссылка кнопки 1"><input value={banner.buttonHref} onChange={(event) => updateBanner(banner.id, { buttonHref: event.target.value })} className="admin-input" /></LibraryField>
        <LibraryField label="Текст кнопки 2"><input value={banner.secondaryButtonText || ""} onChange={(event) => updateBanner(banner.id, { secondaryButtonText: event.target.value })} className="admin-input" placeholder="Например: Каталог" /></LibraryField>
        <LibraryField label="Ссылка кнопки 2"><input value={banner.secondaryButtonHref || ""} onChange={(event) => updateBanner(banner.id, { secondaryButtonHref: event.target.value })} className="admin-input" placeholder="Например: /catalog" /></LibraryField>
        <LibraryField label="Где использовать"><select value={banner.placement} onChange={event => updateBanner(banner.id, { placement: event.target.value })} className="admin-input"><option value="home">Главный экран — слайд</option><option value="hero">Главный экран</option><option value="manual">Отдельный блок редактора</option><option value="catalog">Каталог</option><option value="product">Товар</option></select></LibraryField>
        <LibraryField label="Порядок"><input type="number" value={banner.sortOrder} onChange={(event) => updateBanner(banner.id, { sortOrder: Number(event.target.value) })} className="admin-input" /></LibraryField>
        <LibraryField label="Размер заголовка"><select value={banner.titleSize || "lg"} onChange={(event) => updateBanner(banner.id, { titleSize: event.target.value })} className="admin-input"><option value="md">Средний</option><option value="lg">Большой</option><option value="xl">Очень большой</option></select></LibraryField>
        <LibraryField label="Размер описания"><select value={banner.textSize || "md"} onChange={(event) => updateBanner(banner.id, { textSize: event.target.value })} className="admin-input"><option value="sm">Компактный</option><option value="md">Обычный</option><option value="lg">Крупный</option></select></LibraryField>
        <LibraryField label="Тон"><select value={banner.tone} onChange={(event) => updateBanner(banner.id, { tone: event.target.value })} className="admin-input"><option value="blue">Тёплый акцент</option><option value="dark">Тёмный</option><option value="light">Светлый</option></select></LibraryField>
        <LibraryField label="Макет"><select value={banner.layout} onChange={(event) => updateBanner(banner.id, { layout: event.target.value })} className="admin-input"><option value="split">Текст + фото</option><option value="image-bg">Фото фоном</option><option value="compact">Компактный</option></select></LibraryField>
        <div className="md:col-span-2 grid gap-4 lg:grid-cols-3">
          <ImageDropZone
            label="Фото светлая тема"
            hint="Загрузите фото баннера для светлой темы или вставьте ссылку ниже."
            recommendedSize="1920×800 px"
            recommendedFormat="JPG / WEBP, широкий баннер"
            value={banner.imageLight}
            onChange={(value) => updateBanner(banner.id, { imageLight: value })}
          />
          <ImageDropZone
            label="Фото тёмная тема"
            hint="Можно загрузить отдельную картинку для тёмной темы."
            recommendedSize="1920×800 px"
            recommendedFormat="JPG / WEBP, широкий баннер"
            value={banner.imageDark}
            onChange={(value) => updateBanner(banner.id, { imageDark: value })}
          />
          <ImageDropZone
            label="Фото для телефона"
            hint="Вертикальная или компактная версия для мобильного экрана."
            recommendedSize="900×1200 px"
            recommendedFormat="JPG / WEBP, 3:4"
            value={banner.imageMobile}
            onChange={(value) => updateBanner(banner.id, { imageMobile: value })}
          />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => updateBanner(banner.id, { enabled: !banner.enabled })} className={`rounded-xl border px-5 py-3 text-sm font-semibold ${banner.enabled ? "border-green-500/30 bg-green-500/10 text-green-300" : "border-red-500/30 bg-red-500/10 text-red-300"}`}>{banner.enabled ? "Активен" : "Скрыт"}</button>
        <button type="button" disabled={disabled} onClick={() => deleteBanner(banner)} className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/15 disabled:opacity-50">Удалить</button>
      </div>
    </div>
  );
}

function BenefitEditor({ benefit, disabled, updateBenefit, deleteBenefit }: { benefit: SiteBenefit; disabled: boolean; updateBenefit: (id: string, patch: Partial<SiteBenefit>) => void; deleteBenefit: (benefit: SiteBenefit) => void }) {
  return (
    <div className="content-studio-fields">
      <div className="grid gap-4 md:grid-cols-2">
        <LibraryField label="Название"><input value={benefit.title} onChange={(event) => updateBenefit(benefit.id, { title: event.target.value })} className="admin-input" /></LibraryField>
        <LibraryField label="Иконка"><input value={benefit.icon} onChange={(event) => updateBenefit(benefit.id, { icon: event.target.value })} className="admin-input" placeholder="✓ / 🚚 / 🛡️" /></LibraryField>
        <LibraryField label="Описание"><textarea value={benefit.description} onChange={(event) => updateBenefit(benefit.id, { description: event.target.value })} className="admin-textarea min-h-[110px]" /></LibraryField>
        <div className="md:col-span-2">
          <ImageDropZone
            label="Фото / иконка преимущества"
            hint="Если фото пустое, покажется текстовая иконка."
            recommendedSize="256×256 px"
            recommendedFormat="PNG / SVG / WEBP, прозрачный фон"
            value={benefit.image}
            onChange={(value) => updateBenefit(benefit.id, { image: value })}
          />
        </div>
        <LibraryField label="Ссылка, если нужна"><input value={benefit.href} onChange={(event) => updateBenefit(benefit.id, { href: event.target.value })} className="admin-input" /></LibraryField>
        <LibraryField label="Порядок"><input type="number" value={benefit.sortOrder} onChange={(event) => updateBenefit(benefit.id, { sortOrder: Number(event.target.value) })} className="admin-input" /></LibraryField>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => updateBenefit(benefit.id, { enabled: !benefit.enabled })} className={`rounded-xl border px-5 py-3 text-sm font-semibold ${benefit.enabled ? "border-green-500/30 bg-green-500/10 text-green-300" : "border-red-500/30 bg-red-500/10 text-red-300"}`}>{benefit.enabled ? "Активно" : "Скрыто"}</button>
        <button type="button" disabled={disabled} onClick={() => deleteBenefit(benefit)} className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/15 disabled:opacity-50">Удалить</button>
      </div>
    </div>
  );
}

function LibraryField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><div className="mb-2 text-sm font-medium text-white/70">{label}</div>{children}</label>;
}
