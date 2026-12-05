"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getOrderStatusOptions, type OrderWorkflowSettings } from "@/lib/order-status";
import { standardFunnel, type OrderFunnelChoice } from "@/lib/order-funnels";

type TransferOrder = {
  id: string;
  status: string;
  orderStatus: string;
  deliveryType: string;
  funnelId: string;
};

export function OrderFunnelTransfer({ order, funnels, standardWorkflow, disabled, onTransfer }: {
  order: TransferOrder;
  funnels: OrderFunnelChoice[];
  standardWorkflow: OrderWorkflowSettings;
  disabled?: boolean;
  onTransfer?: (funnelId: string, stageId: string) => Promise<boolean>;
}) {
  const router = useRouter();
  const [destination, setDestination] = useState("");
  const [stageId, setStageId] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const available = [{ id: standardFunnel, name: "Основная" }, ...funnels].filter(funnel => funnel.id !== order.funnelId);
  if (!available.length) return null;

  function stagesFor(id: string) {
    if (id === standardFunnel) return getOrderStatusOptions(order.deliveryType, standardWorkflow)
      .map(stage => ({ id: stage.value, label: stage.label, orderStatus: stage.value }));
    return funnels.find(funnel => funnel.id === id)?.stages.filter(stage => stage.active) ?? [];
  }

  async function transfer() {
    if (pending || disabled || !stageId) return;
    setPending(true);
    setFeedback("");
    try {
      if (onTransfer) {
        await onTransfer(destination, stageId);
      } else {
        const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: stageId, expectedStatus: order.status, moveToFunnel: destination }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result?.ok) {
          if (response.status === 409) router.refresh();
          throw new Error(result?.error || "Не удалось переместить заказ.");
        }
        setFeedback("Заказ перемещён.");
        router.refresh();
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Не удалось переместить заказ.");
    } finally {
      setPending(false);
    }
  }

  return (
    <details className="admin-funnel-transfer">
      <summary>В другую воронку</summary>
      <fieldset disabled={disabled || pending}>
        <label className="admin-field">Воронка<select value={destination} onChange={event => {
          const id = event.target.value;
          setDestination(id);
          setStageId(stagesFor(id).find(stage => stage.orderStatus === order.orderStatus)?.id ?? "");
          setFeedback("");
        }}>
          <option value="">Выберите воронку</option>
          {available.map(funnel => <option key={funnel.id} value={funnel.id}>{funnel.name}</option>)}
        </select></label>
        {destination && <label className="admin-field">Этап<select value={stageId} onChange={event => setStageId(event.target.value)}>
          <option value="">Выберите этап</option>
          {stagesFor(destination).map(stage => <option value={stage.id} key={stage.id}>{stage.label}</option>)}
        </select></label>}
        <button type="button" className="admin-secondary-button" disabled={!stageId} onClick={() => void transfer()}>{pending ? "Переносим…" : "Переместить заказ"}</button>
      </fieldset>
      {feedback && <p role="status">{feedback}</p>}
    </details>
  );
}
