"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState, useTransition, type PointerEvent } from "react";
import { OrderFunnelTransfer } from "@/components/admin/order-funnel-transfer";
import type { OrderFunnelChoice } from "@/lib/order-funnels";
import {
  getCombinedOrderStatuses,
  getOrderStatusLabel,
  getOrderStatusOptions,
  type OrderWorkflowSettings,
} from "@/lib/order-status";

export type OrderBoardCard = {
  id: string;
  number: string;
  date: string;
  customer: string;
  item: string;
  additionalItems: number;
  total: string;
  delivery: string;
  deliveryType: string;
  assignedTo: string;
  status: string;
  orderStatus: string;
  funnelId: string;
};

type DragSession = {
  pointerId: number;
  order: OrderBoardCard;
  startX: number;
  startY: number;
  x: number;
  y: number;
  started: boolean;
};

const cardsPerColumn = 20;

export function OrderBoard({ orders, workflow, standardWorkflow, deliveryKind, funnelId, funnels }: {
  orders: OrderBoardCard[];
  workflow: OrderWorkflowSettings;
  standardWorkflow: OrderWorkflowSettings;
  deliveryKind?: "courier" | "pickup";
  funnelId: string;
  funnels: OrderFunnelChoice[];
}) {
  const router = useRouter();
  const [optimistic, setOptimistic] = useState<{ id: string; from: string; to: string; leaving: boolean } | null>(null);
  const [refreshing, startTransition] = useTransition();
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [ghost, setGhost] = useState<{ order: OrderBoardCard; x: number; y: number } | null>(null);
  const [target, setTarget] = useState("");
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<DragSession | null>(null);
  const frame = useRef<number | null>(null);
  const busy = pending || refreshing;

  const selectedFunnel = funnels.find(funnel => funnel.id === funnelId);
  const completedStages = new Set(selectedFunnel
    ? selectedFunnel.stages.filter(stage => stage.orderStatus === "completed").map(stage => stage.id)
    : ["completed"]);
  const visibleStatusLabel = (status: string, label: string) => !selectedFunnel && status === "completed" ? "Готово" : label;

  const statuses = deliveryKind ? getOrderStatusOptions(deliveryKind, workflow) : getCombinedOrderStatuses(workflow);
  const columns = new Map(statuses.map(({ value, label }) => {
    const lists = deliveryKind === "pickup" ? [workflow.pickupStatuses] : deliveryKind === "courier" ? [workflow.courierStatuses] : [workflow.courierStatuses, workflow.pickupStatuses];
    const stages = lists.flatMap(stages => stages.filter(stage => stage.active && stage.id === value));
    return [value, { label: visibleStatusLabel(value, [...new Set(stages.map(stage => stage.label))].join(" / ") || label), color: stages[0]?.color ?? "gray", cards: [] as OrderBoardCard[] }];
  }));

  for (const order of orders) {
    const changed = optimistic?.id === order.id && optimistic.from === order.status ? optimistic : null;
    if (changed?.leaving) continue;
    const status = changed?.to ?? order.status;
    if (!columns.has(status)) {
      columns.set(status, { label: visibleStatusLabel(status, getOrderStatusLabel(status, order.deliveryType, workflow)), color: "gray", cards: [] });
    }
    columns.get(status)?.cards.push({ ...order, status });
  }

  let doneCount = 0;
  let activeCount = 0;
  for (const [status, column] of columns) {
    if (completedStages.has(status)) doneCount += column.cards.length;
    else activeCount += column.cards.length;
  }

  function canMove(order: OrderBoardCard, status: string) {
    return order.status !== status && getOrderStatusOptions(order.deliveryType, workflow).some(option => option.value === status);
  }

  async function move(order: OrderBoardCard, status: string, destination?: string) {
    if (saving.current || refreshing || (!destination && !canMove(order, status))) return false;
    saving.current = true;
    setPending(true);
    if (!destination) setOptimistic({ id: order.id, from: order.status, to: status, leaving: false });
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, expectedStatus: order.status, ...(destination && { moveToFunnel: destination }) }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok || result.status !== status) {
        if (response.status === 409) startTransition(() => router.refresh());
        throw new Error(result?.error || "Не удалось изменить этап.");
      }
      if (destination) setOptimistic({ id: order.id, from: order.status, to: status, leaving: true });
      const label = destination
        ? `Заказ ${order.number} перемещён в другую воронку.`
        : completedStages.has(status) && !showDone
          ? `${order.number} · заказ в готовых`
          : `${order.number} · ${visibleStatusLabel(status, getOrderStatusLabel(status, order.deliveryType, workflow))}`;
      setMessage({ text: label, error: false });
      startTransition(() => router.refresh());
      return true;
    } catch (error) {
      setOptimistic(null);
      setMessage({ text: error instanceof Error ? error.message : "Не удалось изменить этап.", error: true });
      return false;
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  if (optimistic && !busy && orders.find(order => order.id === optimistic.id)?.status !== optimistic.from) {
    setOptimistic(null);
  }

  function columnAt(x: number, y: number) {
    const column = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-board-column]");
    return column && board.current?.contains(column) ? column.dataset.boardColumn ?? "" : "";
  }

  const clearDrag = useCallback(() => {
    drag.current = null;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    setTarget("");
    setGhost(null);
  }, []);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && drag.current) clearDrag();
    }
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("keydown", escape);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [clearDrag]);

  function scrollAtEdge() {
    frame.current = null;
    const active = drag.current;
    const container = board.current;
    if (!active?.started || !container) return;
    const rect = container.getBoundingClientRect();
    const edge = Math.min(56, rect.width / 5);
    const shift = active.x > rect.right - edge ? 12 : active.x < rect.left + edge ? -12 : 0;
    if (!shift || active.y < rect.top || active.y > rect.bottom) return;
    const before = container.scrollLeft;
    container.scrollLeft += shift;
    if (before === container.scrollLeft) return;
    setTarget(columnAt(active.x, active.y));
    frame.current = requestAnimationFrame(scrollAtEdge);
  }

  function begin(event: PointerEvent<HTMLElement>, order: OrderBoardCard) {
    if (busy || saving.current || drag.current || !event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
    if (event.target.closest("a, button, select, input, summary, fieldset")) return;
    if (event.pointerType === "touch" && !event.target.closest(".admin-board-grip")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { order, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, started: false };
  }

  function update(event: PointerEvent<HTMLElement>) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    active.x = event.clientX;
    active.y = event.clientY;
    if (!active.started && Math.hypot(active.x - active.startX, active.y - active.startY) < 6) return;
    active.started = true;
    setGhost({ order: active.order, x: active.x, y: active.y });
    setTarget(columnAt(active.x, active.y));
    if (frame.current === null) frame.current = requestAnimationFrame(scrollAtEdge);
  }

  function drop(event: PointerEvent<HTMLElement>) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const status = active.started ? columnAt(event.clientX, event.clientY) : "";
    clearDrag();
    if (status && canMove(active.order, status)) void move(active.order, status);
  }

  const previewHost = ghost ? board.current?.closest(".admin-app") : null;

  return (
    <section aria-label="Доска заявок">
      <div className="admin-board-toolbar">
        <div className="admin-board-feedback" aria-live="polite" data-error={message?.error || undefined}>
          {pending ? "Сохраняем изменения…" : message?.text || `Заказов на рабочей доске · ${activeCount}`}
        </div>
        {completedStages.size > 0 && <button type="button" className="admin-secondary-button admin-board-archive"
          aria-pressed={showDone} onClick={() => setShowDone(value => !value)}>
          {showDone ? "Скрыть готовые" : "Показать готовые"} <span className="admin-count">{doneCount}</span>
        </button>}
      </div>
      {activeCount > 0 && <p className="admin-board-hint">Перетащите карточку в другой столбец. На телефоне потяните за ⠿ или выберите этап в списке.</p>}
      <div className="admin-order-board" ref={board} data-board-dragging={!!ghost || undefined} tabIndex={0} role="region" aria-label="Столбцы статусов">
        {[...columns].map(([status, column]) => {
          const canDrop = !!ghost && canMove(ghost.order, status);
          const limit = limits[status] ?? cardsPerColumn;
          const completed = completedStages.has(status);
          const hideCards = completed && !showDone;
          const emptyText = canDrop ? (completed ? "Перетащите сюда, чтобы завершить заказ" : "Переместить сюда")
            : hideCards ? (column.cards.length ? "Заказы скрыты с рабочей доски" : "Сюда перемещают завершённые заказы")
            : "Заказов нет";
          return (
            <section key={status} className="admin-board-column" aria-label={column.label} data-board-column={status} data-target={canDrop && target === status || undefined}>
              <header className="admin-board-column-head">
                <span className="admin-board-dot" data-color={column.color} />
                <h2>{column.label}</h2>
                <span className="admin-board-count">{column.cards.length}</span>
              </header>
              {(hideCards || column.cards.length === 0) && <p className="admin-board-empty">{emptyText}</p>}
              {!hideCards && column.cards.slice(0, limit).map(order => (
                <article className="admin-board-card" key={order.id} data-dragging={ghost?.order.id === order.id || undefined}
                  onPointerDown={event => begin(event, order)} onPointerMove={update} onPointerUp={drop}
                  onPointerCancel={clearDrag} onLostPointerCapture={clearDrag}>
                  <div className="admin-board-card-top">
                    <Link href={`/nz-console/orders/${encodeURIComponent(order.number)}`} prefetch={false} draggable={false}>{order.number}</Link>
                    <span className="admin-board-grip" aria-hidden="true">⠿</span>
                  </div>
                  <strong className="admin-board-customer">{order.customer}</strong>
                  <p className="admin-board-item">{order.item}{order.additionalItems > 0 && <small>Ещё {order.additionalItems}</small>}</p>
                  <div className="admin-board-card-meta"><strong>{order.total}</strong><time>{order.date}</time></div>
                  <div className="admin-board-card-details"><span>{order.delivery}</span><span>{order.assignedTo || "Без ответственного"}</span></div>
                  <select aria-label={`Статус заявки ${order.number}`} value={order.status} disabled={busy} onChange={event => void move(order, event.target.value)}>
                    {getOrderStatusOptions(order.deliveryType, workflow).every(option => option.value !== order.status) && <option value={order.status}>{visibleStatusLabel(order.status, getOrderStatusLabel(order.status, order.deliveryType, workflow))}</option>}
                    {getOrderStatusOptions(order.deliveryType, workflow).map(option => <option key={option.value} value={option.value}>{visibleStatusLabel(option.value, option.label)}</option>)}
                  </select>
                  <OrderFunnelTransfer order={order} funnels={funnels} standardWorkflow={standardWorkflow} disabled={busy}
                    onTransfer={(destination, stage) => move(order, stage, destination)} />
                </article>
              ))}
              {!hideCards && column.cards.length > limit && <button className="admin-secondary-button admin-board-more" type="button" onClick={() => setLimits(values => ({ ...values, [status]: limit + cardsPerColumn }))}>Показать ещё {Math.min(cardsPerColumn, column.cards.length - limit)}</button>}
            </section>
          );
        })}
      </div>
      {ghost && previewHost && createPortal(<div className="admin-board-drag-preview" aria-hidden="true" style={{ left: ghost.x + 12, top: ghost.y + 12 }}><strong>{ghost.order.number}</strong> · {ghost.order.customer}</div>, previewHost)}
    </section>
  );
}
