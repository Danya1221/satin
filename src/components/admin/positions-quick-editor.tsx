"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PositionCopyButton } from "@/components/admin/position-copy-button";
import { PositionVisibilityButton } from "@/components/admin/position-visibility-button";
import type { AdminPositionRow } from "@/lib/admin-positions-db";

const fields = ["price", "stock"] as const;
type Field = (typeof fields)[number];
type Values = Partial<Record<Field, number>>;
type Draft = { sku: string; expected: Record<Field, number>; text: Record<Field, string> };
type Saved = { id: string; status: string } & Values;

function parseInteger(text: string) {
  const digits = text.replace(/\s/g, "");
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return value <= 2_147_483_647 ? value : null;
}

function positionStatus(status: string, stock: number) {
  if (status === "hidden") return "Скрыта";
  if (status === "draft") return "Черновик";
  return status === "active" && stock > 0 ? "В наличии" : "Нет в наличии";
}

export function PositionsQuickEditor({ rows }: { rows: AdminPositionRow[] }) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [saved, setSaved] = useState<Record<string, Saved>>({});
  const lastRows = useRef(rows);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const changeCount = Object.keys(drafts).length;

  useEffect(() => {
    if (lastRows.current !== rows) setSaved({});
    lastRows.current = rows;
  }, [rows]);

  useEffect(() => {
    if (changeCount === 0) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changeCount]);

  function change(row: AdminPositionRow, field: Field, text: string) {
    setMessage(null);
    setDrafts(previous => {
      const current = previous[row.id] ?? {
        sku: row.sku,
        expected: { price: row.price, stock: row.stock },
        text: { price: String(row.price), stock: String(row.stock) },
      };
      const next = { ...current, text: { ...current.text, [field]: text } };
      const edits = { ...previous, [row.id]: next };
      if (fields.every(key => parseInteger(next.text[key]) === next.expected[key])) delete edits[row.id];
      return edits;
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changeCount || saving) return;
    if (changeCount > 100) {
      setMessage({ text: "За раз можно сохранить до 100 позиций.", error: true });
      return;
    }
    const changes = [];
    for (const [id, draft] of Object.entries(drafts)) {
      const values: Values = {};
      for (const field of fields) {
        const value = parseInteger(draft.text[field]);
        if (value === null) {
          setMessage({ text: `${draft.sku} · введите целое число от 0 в поле «${field === "price" ? "Цена" : "Остаток"}».`, error: true });
          document.getElementById(`quick-${field}-${id}`)?.focus();
          return;
        }
        if (value !== draft.expected[field]) values[field] = value;
      }
      changes.push({ id, expected: draft.expected, values });
    }
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/positions/quick-update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changes }),
      });
      const result = await response.json() as { ok?: boolean; positions?: Saved[]; error?: string };
      if (!response.ok || !result.ok || !result.positions) throw new Error(result.error || "Не удалось сохранить изменения.");
      const updates = result.positions;
      setSaved(previous => ({ ...previous, ...Object.fromEntries(updates.map(row => [row.id, row])) }));
      setDrafts({});
      setMessage({ text: `Сохранено позиций: ${result.positions.length}.`, error: false });
      router.refresh();
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Не удалось сохранить изменения.", error: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-quick-positions" onSubmit={save} aria-label="Цены и остатки позиций">
      <div className="admin-quick-positions-bar">
        <div>
          <strong>Цены и остатки</strong>
          <p aria-live="polite" data-error={message?.error || undefined}>{message?.text || (changeCount ? `Изменено позиций: ${changeCount}` : "Цена 0 — по запросу, остаток 0 — нет в наличии.")}</p>
        </div>
        <div className="admin-quick-positions-actions">
          {changeCount > 0 && <button className="admin-secondary-button" type="button" disabled={saving} onClick={() => { setDrafts({}); setMessage(null); router.refresh(); }}>Сбросить правки</button>}
          <button className="admin-primary-button" type="submit" disabled={saving || !changeCount}>{saving ? "Сохраняем…" : `Сохранить${changeCount ? ` (${changeCount})` : ""}`}</button>
        </div>
      </div>
      <div className="admin-quick-positions-table">
        <div className="admin-quick-positions-head" aria-hidden="true"><span>Позиция</span><span>Цена, ₽</span><span>Остаток, шт.</span><span>Статус</span><span>Действия</span></div>
        {rows.length === 0 && <p className="admin-quick-positions-empty">По выбранным фильтрам позиций нет.</p>}
        {rows.map(serverRow => {
          const row = { ...serverRow, ...saved[serverRow.id] };
          const draft = drafts[row.id];
          return (
            <div className="admin-quick-position" key={row.id} data-edited={Boolean(draft) || undefined}>
              <div className="admin-quick-position-title">
                <Link href={`/nz-console/positions/${encodeURIComponent(row.sku)}`} prefetch={false}>{row.title}</Link>
                <small>{row.sku}</small>
                <small>{[row.brand, row.color, row.memory, row.sim].filter(Boolean).join(" · ")}</small>
                <small>Фото: {row.imageCount}</small>
              </div>
              {fields.map(field => (
                <label key={field}>
                  <span>{field === "price" ? "Цена, ₽" : "Остаток, шт."}</span>
                  <input id={`quick-${field}-${row.id}`} value={draft?.text[field] ?? row[field]} onChange={event => change(row, field, event.target.value)} inputMode="numeric" disabled={saving} aria-label={`${field === "price" ? "Цена" : "Остаток"} · ${row.sku}`} className="admin-input" />
                </label>
              ))}
              <span className="admin-quick-position-status" data-stock={row.status === "active" && row.stock > 0 || undefined}>{positionStatus(row.status, row.stock)}</span>
              <div className="admin-quick-position-menu"><PositionCopyButton productId={row.productId} variantId={row.id} /><PositionVisibilityButton variant={row} /></div>
            </div>
          );
        })}
      </div>
    </form>
  );
}
