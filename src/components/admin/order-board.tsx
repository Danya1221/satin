"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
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
};

const cardsPerColumn = 20;

export function OrderBoard({ orders, workflow }: { orders: OrderBoardCard[]; workflow: OrderWorkflowSettings }) {
  const router = useRouter();
  const [optimistic, setOptimistic] = useState<{ id: string; from: string; to: string } | null>(null);
  const [refreshing, startTransition] = useTransition();
  const saving = useRef(false);
  const [dragging, setDragging] = useState<OrderBoardCard | null>(null);
  const [target, setTarget] = useState("");
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [limits, setLimits] = useState<Record<string, number>>({});

  const columns = new Map(getCombinedOrderStatuses(workflow).map(({ value, label }) => {
    const stages = [workflow.courierStatuses, workflow.pickupStatuses]
      .map(statuses => statuses.find(status => status.active && status.id === value))
      .filter(status => status !== undefined);
    return [value, { label: [...new Set(stages.map(status => status.label))].join(" / ") || label, color: stages[0]?.color ?? "gray", cards: [] as OrderBoardCard[] }];
  }));

  for (const order of orders) {
    const status = optimistic?.id === order.id && optimistic.from === order.status ? optimistic.to : order.status;
    if (!columns.has(status)) {
      columns.set(status, { label: getOrderStatusLabel(status, order.deliveryType, workflow), color: "gray", cards: [] });
    }
    columns.get(status)?.cards.push({ ...order, status });
  }

  function canMove(order: OrderBoardCard, status: string) {
    return order.status !== status && getOrderStatusOptions(order.deliveryType, workflow).some(option => option.value === status);
  }

  async function move(order: OrderBoardCard, status: string) {
    if (saving.current || refreshing || !canMove(order, status)) return;
    saving.current = true;
    setOptimistic({ id: order.id, from: order.status, to: status });
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, expectedStatus: order.status }),
      });
      const result = await response.json() as { ok?: boolean; status?: string; error?: string };
      if (!response.ok || !result.ok || result.status !== status) {
        if (response.status === 409) startTransition(() => router.refresh());
        throw new Error(result.error || "Не удалось изменить статус.");
      }
      setMessage({ text: `${order.number} · ${getOrderStatusLabel(status, order.deliveryType, workflow)}`, error: false });
      startTransition(() => router.refresh());
    } catch (error) {
      setOptimistic(null);
      setMessage({ text: error instanceof Error ? error.message : "Не удалось изменить статус.", error: true });
    } finally {
      saving.current = false;
    }
  }

  // The freshly loaded server state takes over after the status has been confirmed.
  if (optimistic && !saving.current && !refreshing && orders.find(order => order.id === optimistic.id)?.status !== optimistic.from) {
    setOptimistic(null);
  }

  return (
    <section aria-label="Доска заявок">
      <div className="admin-board-feedback" aria-live="polite" data-error={message?.error || undefined}>
        {message?.text || (optimistic && saving.current ? "Сохраняем статус…" : `${orders.length} заявок по фильтрам`)}
      </div>
      <div className="admin-order-board" tabIndex={0} role="region" aria-label="Столбцы статусов">
        {[...columns].map(([status, column]) => {
          const canDrop = dragging !== null && canMove(dragging, status);
          const limit = limits[status] ?? cardsPerColumn;
          return (
            <section key={status} className="admin-board-column" aria-label={column.label} data-target={canDrop && target === status || undefined} onDragOver={event => {
              if (!canDrop || saving.current) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setTarget(status);
            }} onDragLeave={event => {
              if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setTarget(current => current === status ? "" : current);
            }} onDrop={event => {
              if (!canDrop) return;
              event.preventDefault();
              setDragging(null);
              setTarget("");
              if (dragging) void move(dragging, status);
            }}>
              <header className="admin-board-column-head">
                <span className="admin-board-dot" data-color={column.color} />
                <h2>{column.label}</h2>
                <span className="admin-board-count">{column.cards.length}</span>
              </header>
              {column.cards.length === 0 && <p className="admin-board-empty">{canDrop ? "Переместить сюда" : "Заявок нет"}</p>}
              {column.cards.slice(0, limit).map(order => (
                <article className="admin-board-card" key={order.id} data-dragging={dragging?.id === order.id || undefined}>
                  <div className="admin-board-card-top">
                    <Link href={`/nz-console/orders/${encodeURIComponent(order.number)}`} prefetch={false}>{order.number}</Link>
                    <span className="admin-board-grip" aria-hidden="true" draggable={!saving.current && !refreshing} onDragStart={event => {
                      event.dataTransfer.setData("text/plain", order.id);
                      event.dataTransfer.effectAllowed = "move";
                      const card = event.currentTarget.closest("article");
                      if (card) event.dataTransfer.setDragImage(card, 18, 18);
                      setDragging(order);
                    }} onDragEnd={() => { setDragging(null); setTarget(""); }}>⠿</span>
                  </div>
                  <strong className="admin-board-customer">{order.customer}</strong>
                  <p className="admin-board-item">{order.item}{order.additionalItems > 0 && <small>Ещё {order.additionalItems}</small>}</p>
                  <div className="admin-board-card-meta"><strong>{order.total}</strong><time>{order.date}</time></div>
                  <div className="admin-board-card-details"><span>{order.delivery}</span><span>{order.assignedTo || "Без ответственного"}</span></div>
                  <select aria-label={`Статус заявки ${order.number}`} value={order.status} disabled={saving.current || refreshing} onChange={event => void move(order, event.target.value)}>
                    {getOrderStatusOptions(order.deliveryType, workflow, order.status).every(option => option.value !== order.status) && <option value={order.status}>{getOrderStatusLabel(order.status, order.deliveryType, workflow)}</option>}
                    {getOrderStatusOptions(order.deliveryType, workflow, order.status).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </article>
              ))}
              {column.cards.length > limit && <button className="admin-secondary-button admin-board-more" type="button" onClick={() => setLimits(values => ({ ...values, [status]: limit + cardsPerColumn }))}>Показать ещё {Math.min(cardsPerColumn, column.cards.length - limit)}</button>}
            </section>
          );
        })}
      </div>
    </section>
  );
}
