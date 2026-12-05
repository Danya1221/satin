"use client";

import { ImageDropZone } from "@/components/admin/image-drop-zone";
import { StoreIcon, type StoreIconName } from "@/components/store-icon";
import Link from "next/link";
import { SiteContentLibraryForm } from "@/components/admin/site-content-library-form";
import { FaqAdminClient } from "@/components/admin/faq-admin-client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type {
  ModuleDefinition,
  PageBlockSettings,
  PageBlockType,
  PageBuilderState,
  PageKey,
  SitePageBlock,
} from "@/lib/page-builder-db";
import type { SiteEditorSettings } from "@/lib/site-settings-db";
import { normalizeSeasonalMode, seasonalModes } from "@/lib/store-seasons";
import type { SiteContentLibrary } from "@/lib/site-content-library-db";

type SaveState = "idle" | "saving" | "saved" | "error";
type BuilderState = "idle" | "saving" | "saved" | "error";
type SettingsTab = "branding" | "contacts" | "seo" | "display" | "seasonal";

type Props = {
  initialSettings: SiteEditorSettings;
  initialPageBuilder: PageBuilderState;
  initialContentLibrary: SiteContentLibrary;
  productHref: string;
};

const workspaceTabs = [
  { key: "pages", title: "Страницы и блоки", icon: "grid" },
  { key: "media", title: "Баннеры и преимущества", icon: "sparkles" },
  { key: "settings", title: "Настройки магазина", icon: "filter" },
] as const satisfies readonly { key: string; title: string; icon: StoreIconName }[];

const popularPages: PageKey[] = ["home", "catalog", "new", "product", "cart", "faq"];

const settingTabs: Array<{ key: SettingsTab; title: string; text: string }> = [
  { key: "branding", title: "Бренд", text: "Логотип, название и тема сайта." },
  { key: "contacts", title: "Контакты", text: "Телефон, адреса, ПВЗ и соцсети." },
  { key: "display", title: "Отображение", text: "Каталог и карточка товара." },
  { key: "seasonal", title: "Сезонное оформление", text: "Автоматический или ручной выбор сезона." },
  { key: "seo", title: "SEO", text: "Title, description и ключевые слова." },
];

export function SiteEditorForm({ initialSettings, initialPageBuilder, initialContentLibrary, productHref }: Props) {
  const [settings, setSettings] = useState(initialSettings);
  const dirtyBlocks = useRef(new Set<string>());
  const dirtyMedia = useRef(new Map<string, number>());
  const [mediaCount, setMediaCount] = useState(0);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [dirtyCount, setDirtyCount] = useState(0);
  const [savedSettings, setSavedSettings] = useState(JSON.stringify(initialSettings));
  const [saveError, setSaveError] = useState("");
  const [workspaceTab, setWorkspaceTab] = useState<(typeof workspaceTabs)[number]["key"]>("pages");
  const blockInspector = useRef<HTMLElement>(null);
  const settingsDirty = JSON.stringify(settings) !== savedSettings;
  const hasChanges = settingsDirty || dirtyCount > 0 || mediaCount > 0;
  function markDirty(id: string) { dirtyBlocks.current.add(id); setDirtyCount(dirtyBlocks.current.size); }
  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasChanges]);
  const [pageBuilder, setPageBuilder] = useState(initialPageBuilder);
  const [contentLibrary, setContentLibrary] = useState(initialContentLibrary);
  const [activePage, setActivePage] = useState<PageKey>("home");
  const [activeSettingsTab, setActiveSettingsTab] = useState<SettingsTab>("branding");
  const [selectedBlockId, setSelectedBlockId] = useState<string>("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [builderState, setBuilderState] = useState<BuilderState>("idle");
  const [moduleToAdd, setModuleToAdd] = useState<PageBlockType>(
    initialPageBuilder.modules.find((module) => module.pageKeys.includes("home"))?.type ?? "promo-banner"
  );

  const activePageMeta = pageBuilder.pages.find((page) => page.key === activePage) ?? pageBuilder.pages[0];
  const activeBlocks = useMemo(
    () => [...(pageBuilder.blocks[activePage] ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [activePage, pageBuilder.blocks]
  );
  const selectedBlock = activeBlocks.find((block) => block.id === selectedBlockId) ?? activeBlocks[0] ?? null;
  const availableModules = useMemo(
    () => pageBuilder.modules.filter((module) => module.pageKeys.includes(activePage)),
    [activePage, pageBuilder.modules],
  );
  const enabledBlocks = activeBlocks.filter(block => block.enabled).length;
  const busy = saveState === "saving" || builderState === "saving" || mediaBusy;
  const publicHref = activePage === "home" ? "/" : activePage === "product" ? productHref : `/${activePage}`;

  function openBlock(id: string) {
    setSelectedBlockId(id);
    if (window.matchMedia("(max-width: 720px)").matches) {
      requestAnimationFrame(() => { blockInspector.current?.focus({ preventScroll: true }); blockInspector.current?.scrollIntoView({ block: "start" }); });
    }
  }

  function switchActivePage(pageKey: PageKey) {
    setActivePage(pageKey);
    setSelectedBlockId("");
    const firstModule = pageBuilder.modules.find((module) => module.pageKeys.includes(pageKey));
    if (firstModule) setModuleToAdd(firstModule.type);
  }

  useEffect(() => {
    if (availableModules.some((module) => module.type === moduleToAdd)) return;
    const firstModule = availableModules[0];
    if (firstModule) setModuleToAdd(firstModule.type);
  }, [activePage, availableModules, moduleToAdd]);

  function updateBranding<K extends keyof SiteEditorSettings["branding"]>(key: K, value: SiteEditorSettings["branding"][K]) {
    setSettings((current) => ({
      ...current,
      branding: {
        ...current.branding,
        [key]: value,
      },
    }));
  }

  function updateContacts<K extends keyof SiteEditorSettings["contacts"]>(key: K, value: SiteEditorSettings["contacts"][K]) {
    setSettings((current) => ({
      ...current,
      contacts: {
        ...current.contacts,
        [key]: value,
      },
    }));
  }

  function updateAddress(
    id: string,
    patch: Partial<SiteEditorSettings["contacts"]["addresses"][number]>
  ) {
    setSettings((current) => {
      const nextAddresses = current.contacts.addresses.map((address) =>
        address.id === id ? { ...address, ...patch } : address
      );
      const normalizedAddresses = patch.isMain
        ? nextAddresses.map((address) => ({ ...address, isMain: address.id === id }))
        : nextAddresses;
      const mainAddress = normalizedAddresses.find((address) => address.isMain) ?? normalizedAddresses[0];

      return {
        ...current,
        contacts: {
          ...current.contacts,
          address: mainAddress?.address ?? current.contacts.address,
          city: mainAddress?.city ?? current.contacts.city,
          workingHours: mainAddress?.workingHours ?? current.contacts.workingHours,
          addresses: normalizedAddresses,
        },
      };
    });
  }

  function addAddress() {
    const id = `address-${Date.now()}`;

    setSettings((current) => ({
      ...current,
      contacts: {
        ...current.contacts,
        addresses: [
          ...current.contacts.addresses,
          {
            id,
            title: "Новая точка",
            type: "pickup",
            city: current.contacts.city || "Москва",
            address: "",
            metro: "",
            workingHours: current.contacts.workingHours || "Ежедневно, 10:00–21:00",
            phone: current.contacts.phone,
            active: true,
            isMain: false,
          },
        ],
      },
    }));
  }

  function removeAddress(id: string) {
    setSettings((current) => {
      const nextAddresses = current.contacts.addresses.filter((address) => address.id !== id);
      const normalizedAddresses = nextAddresses.length
        ? nextAddresses.some((address) => address.isMain)
          ? nextAddresses
          : nextAddresses.map((address, index) => ({ ...address, isMain: index === 0 }))
        : current.contacts.addresses;
      const mainAddress = normalizedAddresses.find((address) => address.isMain) ?? normalizedAddresses[0];

      return {
        ...current,
        contacts: {
          ...current.contacts,
          address: mainAddress?.address ?? current.contacts.address,
          city: mainAddress?.city ?? current.contacts.city,
          workingHours: mainAddress?.workingHours ?? current.contacts.workingHours,
          addresses: normalizedAddresses,
        },
      };
    });
  }

  function updateSeo<K extends keyof SiteEditorSettings["seo"]>(key: K, value: SiteEditorSettings["seo"][K]) {
    setSettings((current) => ({
      ...current,
      seo: {
        ...current.seo,
        [key]: value,
      },
    }));
  }

  function updateLocalBlock(id: string, patch: Partial<SitePageBlock>) {
    markDirty(id);
    setPageBuilder((current) => ({
      ...current,
      blocks: {
        ...current.blocks,
        [activePage]: (current.blocks[activePage] ?? []).map((block) =>
          block.id === id ? { ...block, ...patch } : block
        ),
      },
    }));
  }

  function updateBlockSetting(id: string, key: string, value: PageBlockSettings[string]) {
    markDirty(id);
    setPageBuilder((current) => ({
      ...current,
      blocks: {
        ...current.blocks,
        [activePage]: (current.blocks[activePage] ?? []).map((block) =>
          block.id === id
            ? {
                ...block,
                settings: {
                  ...block.settings,
                  [key]: value,
                },
              }
            : block
        ),
      },
    }));
  }

  async function persist(blocks: SitePageBlock[]) {
    setSaveError("");
    const mediaRevisions = new Map(dirtyMedia.current);
    const media = {
      banners: contentLibrary.banners.filter(item => dirtyMedia.current.has(item.id)),
      benefits: contentLibrary.benefits.filter(item => dirtyMedia.current.has(item.id)),
    };
    const response = await fetch("/api/admin/site-editor", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blocks, media, ...(settingsDirty ? { site: settings } : {}) }),
    }).catch(() => null);
    const payload = await response?.json().catch(() => null) as {
      error?: string;
      blocks?: SitePageBlock[];
      libraryPatch?: SiteContentLibrary;
    } | null;
    if (!response?.ok || !payload) {
      setSaveError(payload?.error || "Нет связи с сервером. Изменения остались в редакторе.");
      return false;
    }

    const savedBlocks = new Map(payload.blocks?.map(block => [block.id, block]));
    setPageBuilder(current => {
      const updated = { ...current.blocks };
      for (const page of current.pages) {
        updated[page.key] = updated[page.key].map(block => savedBlocks.get(block.id) ?? block);
      }
      return { ...current, blocks: updated };
    });
    for (const block of blocks) dirtyBlocks.current.delete(block.id);
    setDirtyCount(dirtyBlocks.current.size);
    setSavedSettings(JSON.stringify(settings));

    const patch = payload.libraryPatch;
    if (patch) {
      const sent = new Map([...media.banners, ...media.benefits].map(item => [item.id, item]));
      const reconcile = <Item extends { id: string; updatedAt: string }>(current: Item[], saved: Item[]) =>
        current.map(item => {
          const published = saved.find(other => other.id === item.id);
          if (!published) return item;
          return Object.is(item, sent.get(item.id)) ? published : { ...item, updatedAt: published.updatedAt };
        });
      setContentLibrary(current => ({
        banners: reconcile(current.banners, patch.banners),
        benefits: reconcile(current.benefits, patch.benefits),
      }));
    }
    for (const item of [...media.banners, ...media.benefits]) {
      if (dirtyMedia.current.get(item.id) === mediaRevisions.get(item.id)) dirtyMedia.current.delete(item.id);
    }
    setMediaCount(dirtyMedia.current.size);
    window.dispatchEvent(new Event("store-settings-updated"));
    try { localStorage.setItem("store-settings-updated", String(Date.now())); } catch {}
    return true;
  }

  function toggleBlock(block: SitePageBlock) {
    updateLocalBlock(block.id, { enabled: !block.enabled });
  }

  function moveBlock(block: SitePageBlock, direction: "up" | "down") {
    const index = activeBlocks.findIndex(item => item.id === block.id);
    const neighbor = activeBlocks[index + (direction === "up" ? -1 : 1)];
    if (!neighbor) return;

    const reordered = [...activeBlocks];
    const neighborIndex = reordered.indexOf(neighbor);
    [reordered[index], reordered[neighborIndex]] = [neighbor, block];
    const orders = activeBlocks.map(item => item.sortOrder);
    const hasDuplicateOrders = new Set(orders).size !== orders.length;
    const updated = reordered.map((item, position) => {
      const sortOrder = hasDuplicateOrders ? (position + 1) * 10 : orders[position];
      if (item.sortOrder === sortOrder) return item;
      markDirty(item.id);
      return { ...item, sortOrder };
    });
    setPageBuilder(current => ({ ...current, blocks: { ...current.blocks, [activePage]: updated } }));
  }

  async function addBlock() {
    if (!availableModules.some((module) => module.type === moduleToAdd)) {
      setBuilderState("error");
      return;
    }

    setSaveError("");
    setBuilderState("saving");

    const response = await fetch("/api/admin/page-blocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pageKey: activePage, type: moduleToAdd, enabled: false }),
    }).catch(() => null);

    const result = await response?.json().catch(() => null) as { block?: SitePageBlock; error?: string } | null;
    if (!response?.ok || !result?.block) {
      setSaveError(result?.error || "Не удалось добавить блок.");
      setBuilderState("error");
      return;
    }

    const lastOrder = activeBlocks.at(-1)?.sortOrder ?? 0;
    const block = { ...result.block, enabled: true, sortOrder: Math.max(result.block.sortOrder, lastOrder + 10) };
    markDirty(block.id);
    setPageBuilder(current => ({ ...current, blocks: { ...current.blocks, [activePage]: [...(current.blocks[activePage] ?? []), block] } }));
    openBlock(block.id);
    setBuilderState("saved");
  }

  async function removeBlock(block: SitePageBlock) {
    const confirmed = window.confirm(`Удалить модуль “${block.title}”? Его можно будет добавить заново.`);

    if (!confirmed) return;

    setSaveError("");
    setBuilderState("saving");

    const response = await fetch(`/api/admin/page-blocks/${block.id}`, {
      method: "DELETE",
    }).catch(() => null);

    if (!response?.ok) {
      setSaveError("Не удалось удалить блок.");
      setBuilderState("error");
      return;
    }

    dirtyBlocks.current.delete(block.id);
    setDirtyCount(dirtyBlocks.current.size);
    setPageBuilder(current => ({ ...current, blocks: { ...current.blocks, [activePage]: current.blocks[activePage].filter(item => item.id !== block.id) } }));
    setSelectedBlockId("");
    setBuilderState("saved");
  }

  async function saveSettings() {
    if (busy || !hasChanges) return false;
    setSaveState("saving");
    setBuilderState("saving");
    const blocks = Object.values(pageBuilder.blocks).flat().filter(block => dirtyBlocks.current.has(block.id));
    const success = await persist(blocks);
    setSaveState(success ? "saved" : "error");
    setBuilderState("idle");
    return success;
  }

  return (
    <main className="content-studio">
      <div className="content-studio-heading">
        <div><h1>Редактор сайта</h1><p>Порядок блоков, баннеры и настройки витрины.</p></div>
        <Link href={workspaceTab === "pages" ? publicHref : "/"} target="_blank" rel="noopener noreferrer" className="admin-secondary-button">
          {workspaceTab === "pages" ? "Открыть страницу" : "Открыть витрину"} <StoreIcon name="external" />
        </Link>
      </div>
      <nav className="content-studio-tabs" aria-label="Разделы редактора">
        {workspaceTabs.map(tab => <button type="button" aria-pressed={workspaceTab === tab.key} key={tab.key} onClick={() => setWorkspaceTab(tab.key)}><StoreIcon name={tab.icon} /><span>{tab.title}</span></button>)}
      </nav>
      <fieldset className="admin-editor-workspace" disabled={busy}>
        <div hidden={workspaceTab !== "pages"}>
          <div className="content-studio-page-picker">
            <label className="admin-field">
              <span>Страница</span>
              <select value={activePage} onChange={event => switchActivePage(event.target.value as PageKey)}>
                <optgroup label="Витрина">{popularPages.map(key => <option value={key} key={key}>{pageBuilder.pages.find(page => page.key === key)?.title}</option>)}</optgroup>
                <optgroup label="Другие страницы">{pageBuilder.pages.filter(page => !popularPages.includes(page.key)).map(page => <option key={page.key} value={page.key}>{page.title}</option>)}</optgroup>
              </select>
            </label>
            <p>{activePageMeta?.description}</p>
          </div>

          <div className="content-studio-split">
            <aside className="content-studio-panel content-studio-sidebar" aria-label="Блоки страницы">
              <div className="content-studio-panel-head"><h2>Блоки страницы</h2><span className="content-studio-counter" aria-label={`Показано ${enabledBlocks} из ${activeBlocks.length}`}>{enabledBlocks} / {activeBlocks.length}</span></div>
              <div className="content-studio-list">
                {activeBlocks.map(block => (
                  <button type="button" key={block.id} className="content-studio-row" aria-pressed={selectedBlock?.id === block.id} onClick={() => openBlock(block.id)}>
                    <StoreIcon name={block.enabled ? "grid" : "menu"} />
                    <span><strong>{block.title || availableModules.find(module => module.type === block.type)?.title || "Блок"}</strong>
                    <small>{dirtyBlocks.current.has(block.id) ? "Есть изменения" : block.enabled ? "На сайте" : "Скрыт"}</small></span>
                    <StoreIcon name="chevron" />
                  </button>
                ))}
                {!activeBlocks.length && <p className="content-studio-empty">На этой странице пока нет блоков.</p>}
              </div>
              {availableModules.length > 0 && <div className="content-studio-add-block">
                <label className="admin-field"><span>Тип нового блока</span><select value={moduleToAdd} onChange={event => setModuleToAdd(event.target.value as PageBlockType)}>
                  {availableModules.map(module => <option key={module.type} value={module.type}>{module.title}</option>)}
                </select></label>
                <button type="button" onClick={addBlock} className="admin-secondary-button"><StoreIcon name="plus" />Добавить блок</button>
              </div>}
            </aside>

            <section className="content-studio-panel content-studio-inspector" ref={blockInspector} tabIndex={-1} aria-label="Настройки блока">
              {selectedBlock ? (
                <ModuleInspector
                  key={selectedBlock.id}
                  block={selectedBlock}
                  module={availableModules.find(module => module.type === selectedBlock.type)}
                  first={activeBlocks[0]?.id === selectedBlock.id}
                  last={activeBlocks.at(-1)?.id === selectedBlock.id}
                  onChange={patch => updateLocalBlock(selectedBlock.id, patch)}
                  onSettingChange={(key, value) => updateBlockSetting(selectedBlock.id, key, value)}
                  onToggle={() => toggleBlock(selectedBlock)}
                  onMove={direction => moveBlock(selectedBlock, direction)}
                  onDelete={() => removeBlock(selectedBlock)}
                  disabled={busy}
                  contentLibrary={contentLibrary}
                />
              ) : <p className="content-studio-empty">Выберите блок из списка или добавьте новый.</p>}
            </section>
          </div>
        </div>

        <div hidden={workspaceTab !== "media"}>
          <SiteContentLibraryForm
            library={contentLibrary}
            onChange={setContentLibrary}
            dirtyIds={dirtyMedia.current}
            onDirty={id => {
              dirtyMedia.current.set(id, (dirtyMedia.current.get(id) ?? 0) + 1);
              setMediaCount(dirtyMedia.current.size);
            }}
            onRemoveDraft={id => { dirtyMedia.current.delete(id); setMediaCount(dirtyMedia.current.size); }}
            busy={busy}
            onBusyChange={setMediaBusy}
          />
        </div>

        <div hidden={workspaceTab !== "settings"}>
          <div className="content-studio-split">
            <aside className="content-studio-panel content-studio-sidebar" aria-label="Разделы настроек">
              <div className="content-studio-list">
                {settingTabs.map(tab => <button type="button" key={tab.key} aria-pressed={activeSettingsTab === tab.key} className="content-studio-row content-studio-settings-row" onClick={() => setActiveSettingsTab(tab.key)}>
                  <span><strong>{tab.title}</strong><small>{tab.text}</small></span><StoreIcon name="chevron" />
                </button>)}
              </div>
            </aside>
            <section className="content-studio-panel content-studio-inspector">
              <div className="content-studio-inspector-head"><h2>{settingTabs.find(tab => tab.key === activeSettingsTab)?.title}</h2></div>
            {activeSettingsTab === "branding" && (
              <BrandingEditor settings={settings} updateBranding={updateBranding} />
            )}
            {activeSettingsTab === "contacts" && (
              <ContactsEditor
                settings={settings}
                updateContacts={updateContacts}
                updateAddress={updateAddress}
                addAddress={addAddress}
                removeAddress={removeAddress}
              />
            )}
            {activeSettingsTab === "seo" && <SeoEditor settings={settings} updateSeo={updateSeo} />}
            {activeSettingsTab === "seasonal" && (
              <Field label="Оформление витрины">
                <select className="admin-input" value={settings.seasonalMode}
                  onChange={event => {
                    const seasonalMode = normalizeSeasonalMode(event.target.value);
                    setSettings(current => ({ ...current, seasonalMode }));
                  }}>
                  {seasonalModes.map(mode => <option key={mode.value} value={mode.value}>{mode.label}</option>)}
                </select>
                <small className="admin-muted">Автоматический режим меняется в первый день каждого сезона по московскому времени.</small>
              </Field>
            )}
            {activeSettingsTab === "display" && <div className="admin-legal-grid">{([
              ["catalog", "Каталог", { showFilters: "Фильтры товаров", showBrandRows: "Группировка по брендам", showLoadMore: "Кнопка «Показать ещё»", showCategorySeoText: "Описание категории" }],
              ["productPage", "Карточка товара", { showRelated: "Похожие товары", showAccessories: "С этим товаром покупают", showSpecs: "Характеристики", showSeoBlock: "Описание и история товара", showDeliveryWarranty: "Условия получения и гарантии", showProductFaq: "Отзывы и вопросы" }],
            ] as const).map(([group, title, items]) => <div key={group}><h3 className="text-xl font-bold mb-5">{title}</h3>{Object.entries(items).map(([key, label]) => <label className="content-studio-toggle" key={key}><input type="checkbox" checked={Boolean((settings[group] as unknown as Record<string, boolean>)[key])} onChange={e => setSettings(current => ({ ...current, [group]: { ...current[group], [key]: e.target.checked } }))}/>{label}</label>)}</div>)}</div>}
            </section>
          </div>
        </div>
      </fieldset>
      <div className="content-studio-footer content-studio-savebar">
        <div className="content-studio-save-label">
          <span className="content-studio-state" data-dirty={hasChanges || undefined}>{hasChanges ? "Есть изменения" : "Сохранено"}</span>
          <p role={saveError || saveState === "error" || builderState === "error" ? "alert" : "status"} data-error={Boolean(saveError || saveState === "error" || builderState === "error") || undefined}>
            {saveError || (saveState === "error" || builderState === "error" ? "Не удалось выполнить действие. Попробуйте ещё раз." : hasChanges
              ? [dirtyCount ? `Блоки · ${dirtyCount}` : "", mediaCount ? `Материалы · ${mediaCount}` : "", settingsDirty ? "Настройки" : ""].filter(Boolean).join(" / ")
              : "Правки появятся на витрине после сохранения.")}
          </p>
        </div>
        <button type="button" onClick={saveSettings} disabled={busy || !hasChanges} className="admin-primary-button"><StoreIcon name="check" />{busy ? "Сохраняем…" : "Сохранить изменения"}</button>
      </div>
    </main>
  );
}

function ModuleInspector({
  block,
  module,
  first,
  last,
  onChange,
  onSettingChange,
  onToggle,
  onMove,
  onDelete,
  disabled,
  contentLibrary,
}: {
  block: SitePageBlock;
  module?: ModuleDefinition;
  first: boolean;
  last: boolean;
  onChange: (patch: Partial<SitePageBlock>) => void;
  onSettingChange: (key: string, value: PageBlockSettings[string]) => void;
  onToggle: () => void;
  onMove: (direction: "up" | "down") => void;
  onDelete: () => void;
  disabled: boolean;
  contentLibrary: SiteContentLibrary;
}) {
  const fixed = !["home", "new"].includes(block.pageKey) && !["promo-banner", "support", "text-image", "product-carousel", "popular-products"].includes(block.type);
  return (
    <div>
      <div className="content-studio-inspector-head">
        <div><h2>{block.title || module?.title || "Блок"}</h2><p>{module?.title ?? block.type}</p></div>
        <label className="content-studio-toggle"><input type="checkbox" checked={block.enabled} onChange={onToggle} /><span>Показывать на сайте</span></label>
      </div>
      {!fixed && <div className="content-studio-actions content-studio-block-actions">
        <button type="button" onClick={() => onMove("up")} disabled={disabled || first} className="admin-secondary-button">↑ Выше</button>
        <button type="button" onClick={() => onMove("down")} disabled={disabled || last} className="admin-secondary-button">↓ Ниже</button>
        <button type="button" onClick={onDelete} disabled={disabled} className="admin-secondary-button content-studio-danger">Удалить блок</button>
      </div>}
      {fixed && <p className="content-studio-hint">Положение системного блока закреплено.</p>}
      <div className="mt-7 grid gap-5 md:grid-cols-2">
        <Field label="Название в админке">
          <input value={block.title} onChange={(event) => onChange({ title: event.target.value })} className="admin-input" />
        </Field>
        <Field label="Комментарий для себя">
          <input value={block.description} onChange={(event) => onChange({ description: event.target.value })} className="admin-input" />
        </Field>
      </div>

      <ModuleSettings block={block} onSettingChange={onSettingChange} contentLibrary={contentLibrary} />
    </div>
  );
}

function ModuleSettings({ block, onSettingChange, contentLibrary }: { block: SitePageBlock; onSettingChange: (key: string, value: PageBlockSettings[string]) => void; contentLibrary: SiteContentLibrary }) {
  const settings = block.settings;

  if (block.type === "faq-header") {
    return (
      <div className="mt-7 grid gap-4 rounded-3xl border border-white/10 bg-black/20 p-5 sm:p-6 md:grid-cols-2">
        <Field label="Заголовок страницы">
          <input
            value={getSettingText(settings, "title")}
            onChange={(event) => onSettingChange("title", event.target.value)}
            className="admin-input"
          />
        </Field>

        <Field label="Подзаголовок">
          <input
            value={getSettingText(settings, "subtitle")}
            onChange={(event) => onSettingChange("subtitle", event.target.value)}
            className="admin-input"
          />
        </Field>

        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-white/70">
          <input
            type="checkbox"
            checked={getSettingBoolean(settings, "showSupportButton", true)}
            onChange={(event) => onSettingChange("showSupportButton", event.target.checked)}
          />
          Показывать кнопку поддержки
        </label>

        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-white/70">
          <input
            type="checkbox"
            checked={getSettingBoolean(settings, "showCatalogButton", true)}
            onChange={(event) => onSettingChange("showCatalogButton", event.target.checked)}
          />
          Показывать кнопку каталога
        </label>

        <Field label="Текст кнопки поддержки">
          <input
            value={getSettingText(settings, "supportButtonText") || "Написать в поддержку"}
            onChange={(event) => onSettingChange("supportButtonText", event.target.value)}
            className="admin-input"
          />
        </Field>

        <Field label="Ссылка кнопки поддержки">
          <input
            value={getSettingText(settings, "supportButtonHref") || "/help"}
            onChange={(event) => onSettingChange("supportButtonHref", event.target.value)}
            className="admin-input"
          />
        </Field>

        <Field label="Текст кнопки каталога">
          <input
            value={getSettingText(settings, "catalogButtonText") || "Перейти в каталог"}
            onChange={(event) => onSettingChange("catalogButtonText", event.target.value)}
            className="admin-input"
          />
        </Field>

        <Field label="Ссылка кнопки каталога">
          <input
            value={getSettingText(settings, "catalogButtonHref") || "/catalog"}
            onChange={(event) => onSettingChange("catalogButtonHref", event.target.value)}
            className="admin-input"
          />
        </Field>
      </div>
    );
  }

  if (block.type === "promo-banner") {
    return <BannerModuleEditor settings={settings} onSettingChange={onSettingChange} contentLibrary={contentLibrary} />;
  }

  if (block.type === "benefits") {
    return <BenefitsModuleEditor settings={settings} onSettingChange={onSettingChange} contentLibrary={contentLibrary} />;
  }

  if (block.type === "faq-content") {
    return (
      <div className="mt-7">
        <div className="mb-5 rounded-3xl border border-blue-500/20 bg-blue-500/10 p-5">
          <div className="text-xs font-medium uppercase tracking-[0.16em] text-blue-300">
            Контент страницы FAQ
          </div>
          <h3 className="mt-2 text-xl font-bold">Разделы, вопросы, ответы, фото и нижние карточки</h3>
          <p className="mt-2 text-sm leading-relaxed text-white/50">
            Всё редактируется здесь. Отдельно переходить в другой раздел админки больше не нужно.
          </p>
        </div>
        <FaqAdminClient />
      </div>
    );
  }

  const hasTextFields = ["hero", "category-grid", "popular-products", "new-arrivals", "text-image", "product-carousel", "catalog-header", "catalog-empty", "support"].includes(block.type);
  const hasButtonFields = ["text-image", "hero", "category-grid", "popular-products", "new-arrivals", "product-carousel"].includes(block.type);
  const hasImageField = ["text-image"].includes(block.type);
  const hasLimitField = ["category-grid", "popular-products", "new-arrivals", "product-carousel", "related-products", "catalog-grid"].includes(block.type);
  const hasFilterField = block.type === "product-carousel";
  const hasToneField = ["text-image"].includes(block.type);

  return (
    <div className="mt-7 rounded-3xl border border-white/10 bg-black/20 p-5 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.16em] text-white/35">Основные поля</div>
          <h3 className="mt-2 text-xl font-bold tracking-[-0.035em]">Что видно на сайте</h3>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {block.type === "hero" && <><label className="admin-field"><span>Автоматически менять слайды</span><input type="checkbox" checked={settings.autoplay !== false} onChange={e => onSettingChange("autoplay", e.target.checked)} /></label><Field label="Интервал, секунд"><input type="number" min="3" max="30" value={Number(settings.interval)||6} onChange={e => onSettingChange("interval", Number(e.target.value))} className="admin-input" /></Field><label className="admin-field"><span>Вторая кнопка</span><input type="checkbox" checked={settings.showSecondaryButton !== false} onChange={e => onSettingChange("showSecondaryButton", e.target.checked)} /></label><p className="admin-muted">Слайды и фотографии настраиваются во вкладке «Баннеры и преимущества». Выберите размещение «Главный экран». Пустой текст кнопки скрывает её.</p></>}
        {hasTextFields && (
          <>
            <Field label="Заголовок">
              <input value={getSettingText(settings, "title")} onChange={(event) => onSettingChange("title", event.target.value)} className="admin-input" />
            </Field>
            <Field label="Описание">
              <input value={getSettingText(settings, "subtitle")} onChange={(event) => onSettingChange("subtitle", event.target.value)} className="admin-input" />
            </Field>
          </>
        )}

        {hasButtonFields && (
          <>
            <Field label="Текст кнопки">
              <input value={getSettingText(settings, "buttonText")} onChange={(event) => onSettingChange("buttonText", event.target.value)} className="admin-input" />
            </Field>
            <Field label="Куда ведёт кнопка">
              <input value={getSettingText(settings, "buttonHref")} onChange={(event) => onSettingChange("buttonHref", event.target.value)} className="admin-input" />
            </Field>
          </>
        )}

        {hasImageField && (
          <Field label="Картинка / баннер · рекомендуется 1600×900 px">
            <ImageDropZone value={getSettingText(settings, "image")} onChange={value => onSettingChange("image", value)} label="Изображение блока" recommendedSize="1600×900" />
          </Field>
        )}

        {hasLimitField && (
          <Field label="Сколько показывать">
            <input type="number" min={1} value={getSettingNumber(settings, "limit", 12)} onChange={(event) => onSettingChange("limit", Number(event.target.value))} className="admin-input" />
          </Field>
        )}

        {hasFilterField && (
          <Field label="Какие товары брать">
            <select value={getSettingText(settings, "filter") || "all"} onChange={(event) => onSettingChange("filter", event.target.value)} className="admin-input">
              <option value="all">Все товары</option>
              <option value="popular">Популярные</option>
              <option value="new">Новинки</option>
            </select>
          </Field>
        )}

        {hasButtonFields && (
          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-white/70">
            <input type="checkbox" checked={getSettingBoolean(settings, "showButton", true)} onChange={(event) => onSettingChange("showButton", event.target.checked)} />
            Показывать кнопку
          </label>
        )}

        {block.type === "text-image" && (
          <Field label="Где картинка">
            <select value={getSettingText(settings, "imageSide") || "right"} onChange={(event) => onSettingChange("imageSide", event.target.value)} className="admin-input">
              <option value="right">Справа</option>
              <option value="left">Слева</option>
            </select>
          </Field>
        )}

        {hasToneField && (
          <Field label="Стиль блока">
            <select value={getSettingText(settings, "tone") || "blue"} onChange={(event) => onSettingChange("tone", event.target.value)} className="admin-input">
              <option value="blue">Тёплый акцент</option>
              <option value="dark">Тёмный</option>
              <option value="light">Светлый</option>
            </select>
          </Field>
        )}
      </div>

      {!hasTextFields && !hasButtonFields && !hasImageField && !hasLimitField && !hasFilterField ? (
        <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.025] p-4 text-sm text-white/45">
          У этого системного блока пока нет полей. Его можно включить, скрыть или поменять порядок.
        </div>
      ) : null}
    </div>
  );
}

function BannerModuleEditor({
  settings,
  onSettingChange,
  contentLibrary,
}: {
  settings: PageBlockSettings;
  onSettingChange: (key: string, value: PageBlockSettings[string]) => void;
  contentLibrary: SiteContentLibrary;
}) {
  const selectedBannerId = getSettingText(settings, "bannerId");
  const selectedBanner = contentLibrary.banners.find((banner) => banner.id === selectedBannerId);

  return (
    <div className="mt-7 rounded-3xl border border-white/10 bg-black/20 p-5 sm:p-6">
      <div>
        <div className="text-xs font-medium uppercase tracking-[0.16em] text-white/35">Баннер из библиотеки</div>
        <h3 className="mt-2 text-xl font-bold tracking-[-0.035em]">Что показываем на сайте</h3>
        <p className="mt-2 text-sm text-white/45">Выберите готовый баннер из раздела «Баннеры и преимущества».</p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Field label="Выбрать баннер">
          <select value={selectedBannerId} onChange={(event) => onSettingChange("bannerId", event.target.value)} className="admin-input">
            <option value="">Не выбран — использовать ручные поля</option>
            {contentLibrary.banners.map((banner) => (
              <option key={banner.id} value={banner.id}>{banner.adminTitle}</option>
            ))}
          </select>
        </Field>
        <Field label="Ручной заголовок, если баннер не выбран">
          <input value={getSettingText(settings, "title")} onChange={(event) => onSettingChange("title", event.target.value)} className="admin-input" />
        </Field>
        <Field label="Ручное описание">
          <input value={getSettingText(settings, "subtitle")} onChange={(event) => onSettingChange("subtitle", event.target.value)} className="admin-input" />
        </Field>
        <Field label="Ручная картинка · рекомендуется 1920×800 px">
          <input value={getSettingText(settings, "image")} onChange={(event) => onSettingChange("image", event.target.value)} className="admin-input" />
        </Field>
      </div>

      {selectedBanner ? (
        <div className="mt-5 rounded-2xl border border-blue-500/25 bg-blue-500/10 p-4 text-sm text-blue-100/80">
          Выбран: <b>{selectedBanner.adminTitle}</b>. Текст, картинки и ссылка редактируются в блоке “Баннеры и преимущества” ниже.
        </div>
      ) : null}
    </div>
  );
}

function BenefitsModuleEditor({
  settings,
  onSettingChange,
  contentLibrary,
}: {
  settings: PageBlockSettings;
  onSettingChange: (key: string, value: PageBlockSettings[string]) => void;
  contentLibrary: SiteContentLibrary;
}) {
  return (
    <div className="mt-7 rounded-3xl border border-white/10 bg-black/20 p-5 sm:p-6">
      <div>
        <div className="text-xs font-medium uppercase tracking-[0.16em] text-white/35">Преимущества из библиотеки</div>
        <h3 className="mt-2 text-xl font-bold tracking-[-0.035em]">Настройки блока</h3>
        <p className="mt-2 text-sm text-white/45">Карточки преимуществ создаются ниже в библиотеке. Здесь меняется только заголовок и вид блока.</p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Field label="Заголовок блока">
          <input value={getSettingText(settings, "title")} onChange={(event) => onSettingChange("title", event.target.value)} className="admin-input" />
        </Field>
        <Field label="Описание блока">
          <input value={getSettingText(settings, "subtitle")} onChange={(event) => onSettingChange("subtitle", event.target.value)} className="admin-input" />
        </Field>
        <Field label="Стиль">
          <select value={getSettingText(settings, "style") || "cards"} onChange={(event) => onSettingChange("style", event.target.value)} className="admin-input">
            <option value="cards">Карточки</option>
            <option value="line">В одну строку</option>
            <option value="compact">Компактно</option>
          </select>
        </Field>
        <Field label="Сколько показывать">
          <input type="number" min={1} value={getSettingNumber(settings, "limit", 6)} onChange={(event) => onSettingChange("limit", Number(event.target.value))} className="admin-input" />
        </Field>
      </div>

      <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-4 text-sm text-white/45">
        Активных преимуществ в библиотеке: {contentLibrary.benefits.filter((benefit) => benefit.enabled && benefit.placement === "store").length}.
      </div>
    </div>
  );
}

function BrandingEditor({ settings, updateBranding }: { settings: SiteEditorSettings; updateBranding: <K extends keyof SiteEditorSettings["branding"]>(key: K, value: SiteEditorSettings["branding"][K]) => void }) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Название магазина"><input value={settings.branding.storeName} onChange={(event) => updateBranding("storeName", event.target.value)} className="admin-input" /></Field>
        <Field label="Тема сайта по умолчанию">
          <select className="admin-input" value={settings.branding.defaultTheme} onChange={(event) => updateBranding("defaultTheme", event.target.value as SiteEditorSettings["branding"]["defaultTheme"])}>
            <option value="system">Системная</option>
            <option value="light">Светлая</option>
            <option value="dark">Тёмная</option>
          </select>
        </Field>
        <Field label="Логотип для тёмной темы · рекомендуется 600×200 px, PNG/SVG"><input value={settings.branding.logoLight} onChange={(event) => updateBranding("logoLight", event.target.value)} className="admin-input" placeholder="/logo-light.png" /></Field>
        <Field label="Логотип для светлой темы · рекомендуется 600×200 px, PNG/SVG"><input value={settings.branding.logoDark} onChange={(event) => updateBranding("logoDark", event.target.value)} className="admin-input" placeholder="/logo-light.png" /></Field>
        <Field label="Мобильный логотип · рекомендуется 256×256 px, PNG/SVG"><input value={settings.branding.mobileLogo} onChange={(event) => updateBranding("mobileLogo", event.target.value)} className="admin-input" placeholder="Можно оставить пустым — возьмётся основной" /></Field>
        <Field label="Favicon / иконка вкладки · рекомендуется 64×64 px, PNG/ICO"><input value={settings.branding.favicon} onChange={(event) => updateBranding("favicon", event.target.value)} className="admin-input" placeholder="/quantumm-icon-32.png" /></Field>
        <Field label="Основной цвет"><input value={settings.branding.primaryColor} onChange={(event) => updateBranding("primaryColor", event.target.value)} className="admin-input" /></Field>
        <Field label="Акцентный цвет"><input value={settings.branding.accentColor} onChange={(event) => updateBranding("accentColor", event.target.value)} className="admin-input" /></Field>
      </div>

      <div className="rounded-3xl border border-white/10 bg-black/20 p-5 sm:p-6">
        <div className="text-xs font-medium uppercase tracking-[0.16em] text-white/35">Мобильная нижняя панель</div>
        <h3 className="mt-2 text-xl font-bold tracking-[-0.035em]">Иконки навигации</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/45">
          Можно поставить эмодзи, короткий символ или путь к картинке. Для загружаемых иконок рекомендуется 128×128 px, SVG или PNG с прозрачным фоном.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <NavIconEditor label="Главная" value={settings.branding.navIconHome} onChange={(value) => updateBranding("navIconHome", value)} />
          <NavIconEditor label="Каталог" value={settings.branding.navIconCatalog} onChange={(value) => updateBranding("navIconCatalog", value)} />
          <NavIconEditor label="Новинки" value={settings.branding.navIconNew} onChange={(value) => updateBranding("navIconNew", value)} />
          <NavIconEditor label="Поддержка" value={settings.branding.navIconSupport} onChange={(value) => updateBranding("navIconSupport", value)} />
          <NavIconEditor label="Корзина" value={settings.branding.navIconCart} onChange={(value) => updateBranding("navIconCart", value)} />
        </div>
      </div>
    </div>
  );
}

function ContactsEditor({
  settings,
  updateContacts,
  updateAddress,
  addAddress,
  removeAddress,
}: {
  settings: SiteEditorSettings;
  updateContacts: <K extends keyof SiteEditorSettings["contacts"]>(key: K, value: SiteEditorSettings["contacts"][K]) => void;
  updateAddress: (id: string, patch: Partial<SiteEditorSettings["contacts"]["addresses"][number]>) => void;
  addAddress: () => void;
  removeAddress: (id: string) => void;
}) {
  return (
    <div>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Телефон"><input value={settings.contacts.phone} onChange={(event) => updateContacts("phone", event.target.value)} className="admin-input" /></Field>
        <Field label="Подпись телефона"><input value={settings.contacts.phoneText} onChange={(event) => updateContacts("phoneText", event.target.value)} className="admin-input" /></Field>
        <Field label="E-mail"><input value={settings.contacts.email} onChange={(event) => updateContacts("email", event.target.value)} className="admin-input" /></Field>
        <Field label="Подпись e-mail"><input value={settings.contacts.emailText} onChange={(event) => updateContacts("emailText", event.target.value)} className="admin-input" /></Field>
        <Field label="Telegram"><input value={settings.contacts.telegram} onChange={(event) => updateContacts("telegram", event.target.value)} className="admin-input" /></Field>
        <Field label="WhatsApp"><input value={settings.contacts.whatsapp} onChange={(event) => updateContacts("whatsapp", event.target.value)} className="admin-input" /></Field>
        <Field label="Город"><input value={settings.contacts.city} onChange={(event) => updateContacts("city", event.target.value)} className="admin-input" /></Field>
        <Field label="Режим работы"><input value={settings.contacts.workingHours} onChange={(event) => updateContacts("workingHours", event.target.value)} className="admin-input" /></Field>
      </div>

      <div className="mt-8 rounded-2xl border border-blue-500/25 bg-blue-500/10 p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-xl font-bold tracking-[-0.035em]">Адреса и точки выдачи</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/50">Эти адреса потом выбираются в способах получения.</p>
          </div>
          <button type="button" onClick={addAddress} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500">Добавить адрес</button>
        </div>
      </div>

      <div className="mt-5 grid gap-4">
        {settings.contacts.addresses.map((address) => (
          <div key={address.id} className="rounded-2xl border border-white/10 bg-black/20 p-5">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Название точки"><input value={address.title} onChange={(event) => updateAddress(address.id, { title: event.target.value })} className="admin-input" /></Field>
              <Field label="Тип">
                <select value={address.type} onChange={(event) => updateAddress(address.id, { type: event.target.value as SiteEditorSettings["contacts"]["addresses"][number]["type"] })} className="admin-input">
                  <option value="showroom">Шоурум</option>
                  <option value="pickup">Пункт выдачи</option>
                  <option value="office">Офис</option>
                </select>
              </Field>
              <Field label="Город"><input value={address.city} onChange={(event) => updateAddress(address.id, { city: event.target.value })} className="admin-input" /></Field>
              <Field label="Метро / ориентир"><input value={address.metro} onChange={(event) => updateAddress(address.id, { metro: event.target.value })} className="admin-input" /></Field>
              <Field label="Адрес"><input value={address.address} onChange={(event) => updateAddress(address.id, { address: event.target.value })} className="admin-input" /></Field>
              <Field label="Режим работы"><input value={address.workingHours} onChange={(event) => updateAddress(address.id, { workingHours: event.target.value })} className="admin-input" /></Field>
              <Field label="Телефон точки"><input value={address.phone} onChange={(event) => updateAddress(address.id, { phone: event.target.value })} className="admin-input" /></Field>
              <div className="grid gap-3 sm:grid-cols-3 md:pt-7">
                <button type="button" onClick={() => updateAddress(address.id, { active: !address.active })} className={`rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${address.active ? "border-green-500/30 bg-green-500/10 text-green-300" : "border-red-500/30 bg-red-500/10 text-red-300"}`}>{address.active ? "Активен" : "Скрыт"}</button>
                <button type="button" onClick={() => updateAddress(address.id, { isMain: true })} className={`rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${address.isMain ? "border-blue-500/40 bg-blue-500/15 text-blue-300" : "border-white/10 bg-white/[0.03] text-white/70 hover:border-blue-500/40"}`}>Главный</button>
                <button type="button" onClick={() => removeAddress(address.id)} className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/15">Удалить</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SeoEditor({ settings, updateSeo }: { settings: SiteEditorSettings; updateSeo: <K extends keyof SiteEditorSettings["seo"]>(key: K, value: SiteEditorSettings["seo"][K]) => void }) {
  return (
    <div className="grid gap-5">
      <Field label="Title главной"><input value={settings.seo.homeTitle} onChange={(event) => updateSeo("homeTitle", event.target.value)} className="admin-input" /></Field>
      <Field label="Description главной"><textarea value={settings.seo.homeDescription} onChange={(event) => updateSeo("homeDescription", event.target.value)} className="admin-textarea min-h-[110px]" /></Field>
      <Field label="Keywords"><input value={settings.seo.keywords} onChange={(event) => updateSeo("keywords", event.target.value)} className="admin-input" /></Field>
    </div>
  );
}

function NavIconEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const presets = ["⌂", "▦", "✦", "?", "🛒", "●", "◆", "■"];
  const isImage =
    /^(data:image\/|\/|https?:\/\/)/i.test(value.trim()) && !imageFailed;
  const storedInDatabase =
    value.startsWith("/api/public-image/setting/") ||
    value.startsWith("data:image/");

  useEffect(() => {
    setImageFailed(false);
  }, [value]);

  function uploadIcon(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;

    if (file.size > 800 * 1024) {
      window.alert("Иконка должна быть не больше 800 КБ.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onChange(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <div className="text-sm font-semibold text-white/80">{label}</div>
      <div className="mt-1 text-[11px] leading-relaxed text-white/40">
        Рекомендуемый размер: 128×128 px · SVG / PNG · прозрачный фон
      </div>

      <div className="mt-3 flex h-16 items-center justify-center rounded-xl border border-white/10 bg-white">
        {isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt=""
            className="h-10 w-10 object-contain"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="text-2xl text-black">{value || "●"}</span>
        )}
      </div>

      {storedInDatabase ? (
        <div className="mt-2 rounded-lg border border-green-500/25 bg-green-500/10 px-2.5 py-2 text-[11px] font-medium text-green-300">
          Сохранено в БД. Путь ниже используется только для показа.
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onChange(preset)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border text-sm ${
              value === preset
                ? "border-blue-500 bg-blue-500/15 text-blue-300"
                : "border-white/10 bg-white/[0.03] text-white/70"
            }`}
          >
            {preset}
          </button>
        ))}
      </div>

      <label className="mt-3 flex cursor-pointer items-center justify-center rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-blue-500">
        Загрузить картинку
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={(event) => {
            uploadIcon(event.target.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
      </label>

      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="admin-input mt-2"
        placeholder="Символ или путь к файлу"
      />

      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          className="mt-2 w-full rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300"
        >
          Удалить иконку
        </button>
      ) : null}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <div className="mb-2 text-sm font-medium text-white/70">{label}</div>
      {children}
    </label>
  );
}

function getSettingText(settings: PageBlockSettings, key: string) {
  const value = settings[key];
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

function getSettingNumber(settings: PageBlockSettings, key: string, fallback: number) {
  const value = settings[key];
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

function getSettingBoolean(settings: PageBlockSettings, key: string, fallback: boolean) {
  const value = settings[key];
  return typeof value === "boolean" ? value : fallback;
}
