"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { funnelColors, funnelOutcomes, type OrderFunnel, type OrderFunnelStage } from "@/lib/order-funnels";
import { StoreIcon } from "@/components/store-icon";

function newFunnel(): OrderFunnel {
  return {
    id: "", name: "", updatedAt: "",
    stages: [
      ["Новый заказ", "blue", "new"], ["В работе", "purple", "in_work"],
      ["Завершён", "green", "completed"], ["Отменён", "red", "cancelled"],
    ].map(([label, color, orderStatus], index) => ({ id: `draft-${index}`, label, color, orderStatus, sortOrder: (index + 1) * 10, active: true })),
  };
}

export function OrderFunnelsForm({ initialFunnels }: { initialFunnels: OrderFunnel[] }) {
  const [funnels, setFunnels] = useState(initialFunnels);
  const [draft, setDraft] = useState(() => initialFunnels[0] ?? newFunnel());
  const [saved, setSaved] = useState(() => JSON.stringify(draft));
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const dirty = JSON.stringify(draft) !== saved;

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ""; }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function open(funnel: OrderFunnel) {
    if (pending || (dirty && !window.confirm("Закрыть воронку без сохранения правок?"))) return;
    setDraft(funnel);
    setSaved(JSON.stringify(funnel));
    setMessage(null);
  }

  function editStage(id: string, patch: Partial<OrderFunnelStage>) {
    setDraft(current => ({ ...current, stages: current.stages.map(stage => stage.id === id ? { ...stage, ...patch } : stage) }));
    setMessage(null);
  }

  function reorder(index: number, offset: number) {
    setDraft(current => {
      const stages = [...current.stages];
      const next = index + offset;
      if (!stages[next]) return current;
      [stages[index], stages[next]] = [stages[next], stages[index]];
      return { ...current, stages };
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/orders/settings/funnels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, stages: draft.stages.map(stage => ({ ...stage, id: stage.id.startsWith("draft-") ? "" : stage.id })) }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.funnel) throw new Error(result?.error || "Не удалось сохранить воронку.");
      const funnel: OrderFunnel = result.funnel;
      setDraft(funnel);
      setSaved(JSON.stringify(funnel));
      setFunnels(current => draft.id ? current.map(item => item.id === funnel.id ? funnel : item) : [...current, funnel]);
      setMessage({ text: "Воронка сохранена и доступна на доске." });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Не удалось сохранить воронку.", error: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="content-studio content-studio-split">
      <aside className="content-studio-panel content-studio-sidebar" aria-label="Список воронок">
        <button type="button" className="admin-primary-button" disabled={pending} onClick={() => open(newFunnel())}><StoreIcon name="plus" />Создать воронку</button>
        <div className="content-studio-list">
          {funnels.map(funnel => <button key={funnel.id} type="button" aria-pressed={draft.id === funnel.id} disabled={pending} className="content-studio-row" onClick={() => open(funnel)}>
            <StoreIcon name="layers" /><span><strong>{funnel.name}</strong><small>Этапов · {funnel.stages.length}</small></span><StoreIcon name="chevron" />
          </button>)}
          {!funnels.length && <p className="content-studio-empty">Создайте первую отдельную воронку.</p>}
        </div>
      </aside>

      <form className="content-studio-panel content-studio-inspector" onSubmit={save}>
        <div className="content-studio-inspector-head">
          <div><h2>{draft.id ? draft.name.trim() || "Воронка" : "Новая воронка"}</h2><p>Порядок этапов здесь совпадает с порядком столбцов на доске.</p></div>
          {draft.id && <Link className="admin-secondary-button" href={`/nz-console/orders?view=board&funnel=${draft.id}`}>Открыть доску</Link>}
        </div>
        <fieldset className="content-studio-fields" disabled={pending}>
          <label className="admin-field">Название воронки<input required maxLength={80} value={draft.name} onChange={event => {
            setDraft({ ...draft, name: event.target.value });
            setMessage(null);
          }} placeholder="Например, Предзаказы" /></label>
          <div className="admin-funnel-stage-list">
            {draft.stages.map((stage, index) => {
              const isNew = stage.id.startsWith("draft-");
              return <fieldset className="admin-funnel-stage" key={stage.id}>
                <legend>Этап {index + 1}</legend>
                <div className="admin-funnel-stage-fields">
                  <label className="admin-field">Название этапа<input required maxLength={80} value={stage.label} onChange={event => editStage(stage.id, { label: event.target.value })} /></label>
                  <label className="admin-field">Цвет<select value={stage.color} onChange={event => editStage(stage.id, { color: event.target.value })}>{funnelColors.map(color => <option value={color.value} key={color.value}>{color.label}</option>)}</select></label>
                  <label className="admin-field">Статус заказа<select disabled={!isNew} value={stage.orderStatus} onChange={event => editStage(stage.id, { orderStatus: event.target.value })}>{funnelOutcomes.map(status => <option value={status.value} key={status.value}>{status.label}</option>)}</select></label>
                </div>
                <div className="content-studio-actions">
                  <button className="admin-secondary-button" type="button" disabled={index === 0} onClick={() => reorder(index, -1)} aria-label={`Поднять этап ${index + 1}`}>Выше</button>
                  <button className="admin-secondary-button" type="button" disabled={index === draft.stages.length - 1} onClick={() => reorder(index, 1)} aria-label={`Опустить этап ${index + 1}`}>Ниже</button>
                  {isNew ? <button className="admin-secondary-button" type="button" disabled={draft.stages.length < 2}
                    onClick={() => setDraft({ ...draft, stages: draft.stages.filter(item => item.id !== stage.id) })}>Убрать этап</button>
                    : <label className="content-studio-toggle"><input type="checkbox" checked={stage.active} onChange={event => editStage(stage.id, { active: event.target.checked })} />Открыт для заказов</label>}
                </div>
              </fieldset>;
            })}
          </div>
          <button type="button" className="admin-secondary-button" disabled={draft.stages.length >= 30} onClick={() => setDraft({
            ...draft, stages: [...draft.stages, { id: `draft-${crypto.randomUUID()}`, label: "", color: "gray", orderStatus: "in_work", sortOrder: draft.stages.length * 10, active: true }],
          })}><StoreIcon name="plus" />Добавить этап</button>
        </fieldset>
        <div className="content-studio-footer content-studio-savebar">
          <p role={message?.error ? "alert" : "status"} data-error={message?.error || undefined}>{message?.text || (dirty ? "Есть несохранённые изменения." : "Статус этапа влияет на историю покупок и доступность отзывов.")}</p>
          <button type="submit" className="admin-primary-button" disabled={pending || (!!draft.id && !dirty)}>{pending ? "Сохраняем…" : "Сохранить воронку"}</button>
        </div>
      </form>
    </div>
  );
}
