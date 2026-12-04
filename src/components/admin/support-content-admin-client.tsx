"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ImageDropZone } from "@/components/admin/image-drop-zone";
import { StoreIcon, type StoreIconName } from "@/components/store-icon";
import type { SupportContent } from "@/lib/support-content-db";

type Feature = SupportContent["features"][number] & { entity: "feature" };
type Question = SupportContent["questions"][number] & { entity: "question" };
type Topic = SupportContent["topics"][number] & { entity: "topic" };
type Entry = Feature | Question | Topic;
type Entity = Entry["entity"];

const sections: { key: Entity; label: string; icon: StoreIconName; add?: string; empty: string }[] = [
  { key: "feature", label: "Преимущества", icon: "shield", add: "Добавить преимущество", empty: "Преимуществ пока нет." },
  { key: "question", label: "Вопросы и ответы", icon: "menu", add: "Добавить вопрос", empty: "Вопросов пока нет." },
  { key: "topic", label: "Темы чата", icon: "help", empty: "Темы пока не загружены." },
];

function fromContent(content: SupportContent | null): Entry[] {
  return [
    ...(content?.features ?? []).map(item => ({ ...item, entity: "feature" as const })),
    ...(content?.questions ?? []).map(item => ({ ...item, entity: "question" as const })),
    ...(content?.topics ?? []).map(item => ({ ...item, entity: "topic" as const })),
  ];
}

function keyOf(item: Entry) {
  return `${item.entity}/${item.id}`;
}

function titleOf(item: Entry) {
  return item.entity === "question" ? item.question : item.title;
}

function descriptionOf(item: Entry) {
  if (item.entity === "topic") return item.intro;
  return item.entity === "question" ? item.answer : item.text;
}

export function SupportContentAdminClient({ initialContent }: { initialContent: SupportContent | null }) {
  const [items, setItems] = useState(() => fromContent(initialContent));
  const [drafts, setDrafts] = useState<Record<string, Entry>>({});
  const [entity, setEntity] = useState<Entity>("feature");
  const [selectedKey, setSelectedKey] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(!initialContent);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const editor = useRef<HTMLElement>(null);

  const draftCount = Object.keys(drafts).length;
  useEffect(() => {
    if (!draftCount) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draftCount]);

  const allEntries = [
    ...items.map(item => drafts[keyOf(item)] ?? item),
    ...Object.values(drafts).filter(item => item.id.startsWith("local-")),
  ];
  const section = sections.find(item => item.key === entity)!;
  const entries = allEntries.filter(item => item.entity === entity);
  const search = query.trim().toLocaleLowerCase("ru");
  const visible = entries.filter(item =>
    (item.entity === "topic" || filter === "all" || item.isActive === (filter === "active")) &&
    (!search || `${titleOf(item)} ${descriptionOf(item)}`.toLocaleLowerCase("ru").includes(search))
  );
  const selected = entries.find(item => keyOf(item) === selectedKey) ?? visible[0];
  const selectedId = selected ? keyOf(selected) : "";
  const dirty = Boolean(drafts[selectedId]);

  function jumpToEditor() {
    if (window.matchMedia("(max-width: 720px)").matches) {
      requestAnimationFrame(() => { editor.current?.focus({ preventScroll: true }); editor.current?.scrollIntoView({ block: "start" }); });
    }
  }

  function openEntry(item: Entry) {
    setSelectedKey(keyOf(item));
    setFeedback(null);
    jumpToEditor();
  }

  async function retry() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/support-content", { cache: "no-store" });
      if (!response.ok) throw new Error();
      setItems(fromContent(await response.json() as SupportContent));
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  function update(item: Entry) {
    setSelectedKey(keyOf(item));
    setDrafts(current => ({ ...current, [keyOf(item)]: item }));
    setFeedback(null);
  }

  function add() {
    if (entity === "topic") return;
    const id = `local-${crypto.randomUUID()}`;
    const sortOrder = Math.max(0, ...entries.map(item => item.entity === "topic" ? 0 : item.sortOrder)) + 10;
    const defaults = { id, sortOrder, isActive: true };
    const item: Entry = entity === "feature"
      ? { ...defaults, entity, title: "", text: "", icon: "✓", image: "" }
      : { ...defaults, entity, question: "", answer: "" };
    setQuery("");
    setFilter("all");
    update(item);
    openEntry(item);
  }

  function clearDraft(key: string) {
    setDrafts(current => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function save(event: FormEvent<HTMLFormElement>, item: Entry) {
    event.preventDefault();
    if (saving || !drafts[keyOf(item)]) return;
    if (item.entity !== "topic" && (!titleOf(item).trim() || (item.entity === "question" && !item.answer.trim()))) {
      setFeedback({ text: "Заполните обязательные поля.", error: true });
      return;
    }
    setSaving(true);
    setFeedback(null);
    const isNew = item.id.startsWith("local-");
    try {
      const response = await fetch("/api/admin/support-content", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.item?.id) throw new Error(result?.error || "Не удалось сохранить. Попробуйте ещё раз.");
      const saved = { ...result.item, entity: item.entity } as Entry;
      setItems(current => isNew
        ? [...current, saved]
        : current.map(other => keyOf(other) === keyOf(item) ? saved : other));
      clearDraft(keyOf(item));
      setSelectedKey(keyOf(saved));
      setFeedback({ text: "Изменения сохранены." });
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "Не удалось сохранить.", error: true });
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: Feature | Question) {
    if (!window.confirm(`Удалить «${titleOf(item)}»?`)) return;
    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/support-content?entity=${item.entity}&id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Не удалось удалить запись. Попробуйте ещё раз.");
      setItems(current => current.filter(other => keyOf(other) !== keyOf(item)));
      clearDraft(keyOf(item));
      setSelectedKey("");
      setFeedback({ text: "Запись удалена." });
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "Не удалось удалить.", error: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="content-studio">
      <div className="content-studio-heading">
        <div>
          <h1>Сервис и поддержка</h1>
          <p>Преимущества магазина, ответы покупателям и начало диалога в чате.</p>
        </div>
        <div className="content-studio-actions">
          <Link className="admin-secondary-button" href="/nz-console/support">Обращения</Link>
          <Link className="admin-secondary-button" href="/help" target="_blank" rel="noopener noreferrer">Открыть помощь <StoreIcon name="external" /></Link>
        </div>
      </div>
      <nav className="content-studio-tabs" aria-label="Разделы поддержки">
        {sections.map(item => (
          <button key={item.key} type="button" aria-pressed={entity === item.key} disabled={saving} onClick={() => {
            setEntity(item.key); setSelectedKey(""); setQuery(""); setFilter("all"); setFeedback(null);
          }}>
            <StoreIcon name={item.icon} /><span>{item.label}</span>
            {!loadError && <small>{allEntries.filter(entry => entry.entity === item.key).length}</small>}
          </button>
        ))}
      </nav>
      {loadError ? (
        <div className="content-studio-panel content-studio-empty">
          <p role="alert">Не удалось загрузить содержимое поддержки.</p>
          <button type="button" disabled={loading} onClick={retry} className="admin-secondary-button">{loading ? "Загрузка…" : "Повторить"}</button>
        </div>
      ) : (
        <div className="content-studio-split">
          <aside className="content-studio-panel content-studio-sidebar" aria-label={section.label}>
            <div className="content-studio-panel-head"><h2>{section.label}</h2><span className="content-studio-counter">{visible.length}</span></div>
            <div className="content-studio-tools">
              {section.add && <button className="admin-primary-button" type="button" disabled={saving} onClick={add}><StoreIcon name="plus" />{section.add}</button>}
              <label className="content-studio-search">
                <StoreIcon name="search" /><input value={query} disabled={saving} onChange={event => { setQuery(event.target.value); setSelectedKey(""); }} placeholder="Поиск по тексту" aria-label="Поиск по тексту" />
              </label>
              {entity !== "topic" && <select value={filter} disabled={saving} onChange={event => { setFilter(event.target.value); setSelectedKey(""); }} aria-label="Видимость записи">
                <option value="all">Все записи</option><option value="active">На сайте</option><option value="hidden">Скрытые</option>
              </select>}
            </div>
            <div className="content-studio-list">
              {visible.map(item => {
                const modified = Boolean(drafts[keyOf(item)]);
                return (
                  <button className="content-studio-row" type="button" key={keyOf(item)} aria-pressed={selectedId === keyOf(item)} disabled={saving} onClick={() => openEntry(item)}>
                    <StoreIcon name={section.icon} />
                    <span><strong>{titleOf(item).trim() || (item.entity === "feature" ? "Новое преимущество" : "Новый вопрос")}</strong><small>{modified ? "Черновик" : item.entity === "topic" ? "Настройки чата" : item.isActive ? "На сайте" : "Скрыто"}</small></span>
                    <StoreIcon name="chevron" />
                  </button>
                );
              })}
              {!visible.length && <p className="content-studio-empty">{entries.length ? "Записи не найдены." : section.empty}</p>}
            </div>
          </aside>

          <section className="content-studio-panel content-studio-inspector" ref={editor} tabIndex={-1} aria-label="Редактирование записи">
            {selected ? (
              <form key={selectedId} onSubmit={event => void save(event, selected)}>
                <div className="content-studio-inspector-head">
                  <div><h2>{titleOf(selected).trim() || (selected.entity === "feature" ? "Новое преимущество" : "Новый вопрос")}</h2><p>{selected.entity === "topic" ? "Первые сообщения и подсказки для покупателя" : "Содержимое страницы помощи"}</p></div>
                  <span className="content-studio-state" data-dirty={dirty || undefined}>{dirty ? "Черновик" : "Сохранено"}</span>
                </div>
                <fieldset disabled={saving} className="content-studio-fields">
                  {selected.entity === "feature" && <FeatureFields item={selected} onChange={update} />}
                  {selected.entity === "question" && <QuestionFields item={selected} onChange={update} />}
                  {selected.entity === "topic" && <TopicFields item={selected} onChange={update} />}
                  {selected.entity !== "topic" && <div className="content-studio-field-grid">
                    <Field label="Порядок на странице"><input type="number" step={1} value={selected.sortOrder} onChange={event => update({ ...selected, sortOrder: Number(event.target.value) })} /></Field>
                    <label className="content-studio-toggle"><input type="checkbox" checked={selected.isActive} onChange={event => update({ ...selected, isActive: event.target.checked })} /><span>Показывать на сайте</span></label>
                  </div>}
                </fieldset>
                <div className={dirty ? "content-studio-footer content-studio-savebar" : "content-studio-footer"}>
                  <p role={feedback?.error ? "alert" : "status"} data-error={feedback?.error || undefined}>{feedback?.text || (draftCount ? `Записей с изменениями · ${draftCount}` : "Нет несохранённых изменений")}</p>
                  <div className="content-studio-actions">
                    {dirty && <button type="button" className="admin-secondary-button" disabled={saving} onClick={() => { clearDraft(selectedId); setFeedback(null); }}>Отменить правки</button>}
                    {!selected.id.startsWith("local-") && selected.entity !== "topic" && <button type="button" className="admin-secondary-button content-studio-danger" disabled={saving} onClick={() => void remove(selected)}>Удалить</button>}
                    <button className="admin-primary-button" type="submit" disabled={saving || !dirty}>{saving ? "Сохраняем…" : "Сохранить запись"}</button>
                  </div>
                </div>
              </form>
            ) : <p className="content-studio-empty" role="status">{feedback?.text || "Выберите запись из списка."}</p>}
          </section>
        </div>
      )}
    </main>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="admin-field"><span>{label}</span>{children}</label>;
}

function FeatureFields({ item, onChange }: { item: Feature; onChange: (item: Feature) => void }) {
  return (
    <>
      <div className="content-studio-field-grid">
        <Field label="Название"><input required maxLength={160} value={item.title} onChange={event => onChange({ ...item, title: event.target.value })} /></Field>
        <Field label="Символ"><input maxLength={10} value={item.icon} onChange={event => onChange({ ...item, icon: event.target.value })} /></Field>
      </div>
      <Field label="Описание"><textarea rows={3} maxLength={500} value={item.text} onChange={event => onChange({ ...item, text: event.target.value })} /></Field>
      <ImageDropZone label="Изображение" value={item.image} onChange={image => onChange({ ...item, image })} recommendedSize="256 × 256 px" />
      <Field label="Или ссылка на изображение"><input value={item.image.startsWith("data:") ? "" : item.image} onChange={event => onChange({ ...item, image: event.target.value })} /></Field>
    </>
  );
}

function QuestionFields({ item, onChange }: { item: Question; onChange: (item: Question) => void }) {
  return (
    <>
      <Field label="Вопрос"><input required maxLength={500} value={item.question} onChange={event => onChange({ ...item, question: event.target.value })} /></Field>
      <Field label="Ответ"><textarea required rows={7} maxLength={4000} value={item.answer} onChange={event => onChange({ ...item, answer: event.target.value })} /></Field>
    </>
  );
}

function TopicFields({ item, onChange }: { item: Topic; onChange: (item: Topic) => void }) {
  return (
    <>
      <Field label="Приветствие"><textarea rows={4} maxLength={2000} value={item.intro} onChange={event => onChange({ ...item, intro: event.target.value })} /></Field>
      <Field label="Подсказка в поле сообщения"><input maxLength={240} value={item.placeholder} onChange={event => onChange({ ...item, placeholder: event.target.value })} /></Field>
      <div className="content-studio-quick">
        <div className="content-studio-panel-head"><h3>Быстрые вопросы <small>{item.quickMessages.length} / 6</small></h3>
          <button type="button" className="admin-secondary-button" disabled={item.quickMessages.length >= 6} onClick={() => onChange({ ...item, quickMessages: [...item.quickMessages, ""] })}>Добавить</button>
        </div>
        {item.quickMessages.map((message, index) => (
          <div className="content-studio-quick-row" key={index}>
            <input maxLength={180} value={message} aria-label={`Быстрый вопрос ${index + 1}`} onChange={event => onChange({ ...item, quickMessages: item.quickMessages.map((value, position) => position === index ? event.target.value : value) })} />
            <button type="button" className="content-studio-icon content-studio-danger" aria-label={`Убрать быстрый вопрос ${index + 1}`} onClick={() => onChange({ ...item, quickMessages: item.quickMessages.filter((_, position) => position !== index) })}><StoreIcon name="trash" /></button>
          </div>
        ))}
      </div>
      <div className="content-studio-chat-preview">
        <h3>Предпросмотр чата</h3>
        <p>{item.intro}</p>
        <div>{item.quickMessages.filter(message => message.trim()).map((message, index) => <span key={index}>{message}</span>)}</div>
        <footer>{item.placeholder}</footer>
      </div>
    </>
  );
}
