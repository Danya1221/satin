import "server-only";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { funnelColors, funnelOutcomes, type OrderFunnel } from "@/lib/order-funnels";

const includeStages = { stages: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } } satisfies Prisma.OrderFunnelInclude;
type FunnelRecord = Prisma.OrderFunnelGetPayload<{ include: typeof includeStages }>;

function serialize(funnel: FunnelRecord): OrderFunnel {
  return { id: funnel.id, name: funnel.name, updatedAt: funnel.updatedAt.toISOString(), stages: funnel.stages };
}

export async function getOrderFunnels() {
  const funnels = await prisma.orderFunnel.findMany({ include: includeStages, orderBy: { createdAt: "asc" } });
  return funnels.map(serialize);
}

export async function getOrderFunnel(id: string) {
  const funnel = await prisma.orderFunnel.findUnique({ where: { id }, include: includeStages });
  return funnel ? serialize(funnel) : null;
}

export class FunnelConflict extends Error {}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export async function saveOrderFunnel(value: unknown) {
  const input = record(value);
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name || name.length > 80) throw new Error("Введите название воронки, до 80 символов.");
  if (!Array.isArray(input.stages) || input.stages.length < 1 || input.stages.length > 30) {
    throw new Error("Добавьте от 1 до 30 этапов.");
  }

  const stages = input.stages.map((value, index) => {
    const data = record(value);
    const label = typeof data.label === "string" ? data.label.trim() : "";
    if (!label || label.length > 80) throw new Error("Назовите каждый этап, до 80 символов.");
    const id = typeof data.id === "string" ? data.id : "";
    const color = funnelColors.find(option => option.value === data.color)?.value;
    const orderStatus = funnelOutcomes.find(option => option.value === data.orderStatus)?.value;
    if (!color || !orderStatus) throw new Error("Выберите цвет и статус заказа для каждого этапа.");
    return { id, label, color, orderStatus, active: data.active !== false, sortOrder: (index + 1) * 10 };
  });
  const stageIds = stages.flatMap(stage => stage.id ? [stage.id] : []);
  if (new Set(stageIds).size !== stageIds.length) throw new Error("В воронке повторяются этапы.");
  if (!stages.some(stage => stage.active)) throw new Error("Оставьте хотя бы один открытый этап.");

  const id = typeof input.id === "string" ? input.id : "";
  if (!id) {
    if (stageIds.length) throw new Error("Эта воронка уже сохранена. Откройте её из списка.");
    const funnel = await prisma.orderFunnel.create({
      data: { name, stages: { create: stages.map(({ id: _id, ...stage }) => stage) } },
      include: includeStages,
    });
    return serialize(funnel);
  }

  return prisma.$transaction(async tx => {
    const current = await tx.orderFunnel.findUnique({ where: { id }, include: includeStages });
    if (!current || input.updatedAt !== current.updatedAt.toISOString()) {
      throw new FunnelConflict("Воронка изменилась в другой вкладке. Обновите список перед сохранением.");
    }
    const currentStages = new Map(current.stages.map(stage => [stage.id, stage]));
    if (currentStages.size !== stageIds.length || stageIds.some(stageId => !currentStages.has(stageId))) {
      throw new Error("Сохранённые этапы можно закрыть для новых заказов.");
    }

    const funnel = await tx.orderFunnel.update({
      where: { id, updatedAt: current.updatedAt },
      data: {
        name,
        updatedAt: new Date(Math.max(Date.now(), current.updatedAt.getTime() + 1)),
        stages: {
          create: stages.filter(stage => !stage.id).map(({ id: _id, ...stage }) => stage),
          update: stages.filter(stage => stage.id).map(({ id, orderStatus, ...stage }) => {
            if (orderStatus !== currentStages.get(id)?.orderStatus) {
              throw new Error("Статус сохранённого этапа закреплён. Добавьте новый этап для другого статуса.");
            }
            return { where: { id }, data: stage };
          }),
        },
      },
      include: includeStages,
    });
    return serialize(funnel);
  });
}
