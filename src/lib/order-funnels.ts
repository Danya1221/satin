import type { OrderStatusColor, OrderWorkflowSettings } from "@/lib/order-status";

export const standardFunnel = "standard";
export const funnelOutcomes = [
  { value: "new", label: "Новый заказ" },
  { value: "confirming", label: "На подтверждении" },
  { value: "in_work", label: "В работе" },
  { value: "ready", label: "Готов к выдаче или доставке" },
  { value: "completed", label: "Завершён" },
  { value: "cancelled", label: "Отменён" },
] as const;
export type FunnelOutcome = (typeof funnelOutcomes)[number]["value"];

export const funnelColors = [
  { value: "blue", label: "Синий" }, { value: "orange", label: "Оранжевый" },
  { value: "purple", label: "Фиолетовый" }, { value: "cyan", label: "Голубой" },
  { value: "green", label: "Зелёный" }, { value: "red", label: "Красный" },
  { value: "gray", label: "Серый" },
] as const;

export type OrderFunnelStage = {
  id: string;
  label: string;
  color: string;
  orderStatus: string;
  sortOrder: number;
  active: boolean;
};

export type OrderFunnel = {
  id: string;
  name: string;
  updatedAt: string;
  stages: OrderFunnelStage[];
};

export type OrderFunnelChoice = Pick<OrderFunnel, "id" | "name" | "stages">;

export function workflowForFunnel(funnel: OrderFunnelChoice): OrderWorkflowSettings {
  const stages = funnel.stages.map(stage => ({ ...stage, color: stage.color as OrderStatusColor }));
  const first = stages.find(stage => stage.active)?.id ?? "";
  return {
    courierStatuses: stages,
    pickupStatuses: stages,
    defaultCourierStatus: first,
    defaultPickupStatus: first,
    resetStatusOnDeliveryChange: false,
  };
}
