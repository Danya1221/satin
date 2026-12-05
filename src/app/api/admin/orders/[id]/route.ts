import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { canAccessAdminSection } from "@/lib/admin-access";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { standardFunnel } from "@/lib/order-funnels";
import { getOrderWorkflowSettings } from "@/lib/order-workflow-db";
import {
  getDefaultOrderStatus,
  getOrderStatusLabel,
  getStatusesForDelivery,
} from "@/lib/order-status";

type DraftItem = {
  variantId?: unknown;
  quantity?: unknown;
  price?: unknown;
};

type UpdateBody = {
  customerId?: unknown;
  customerName?: unknown;
  phone?: unknown;
  email?: unknown;
  deliveryType?: unknown;
  deliveryFee?: unknown;
  deliveryCarrier?: unknown;
  address?: unknown;
  pickupPoint?: unknown;
  paymentMethod?: unknown;
  status?: unknown;
  expectedStatus?: unknown;
  expectedFunnelStageId?: unknown;
  moveToFunnel?: unknown;
  comment?: unknown;
  managerComment?: unknown;
  items?: unknown;
};

function normalizeText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function positiveInteger(value: unknown, fallback = 1) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(1, Math.trunc(parsed)) : fallback;
}

async function prepareItems(rawItems: DraftItem[]) {
  if (!rawItems.length) throw new Error("Добавь хотя бы один товар.");

  const variantIds = rawItems.map((item) => normalizeText(item.variantId)).filter(Boolean);
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: { product: true },
  });
  const variantsById = new Map(variants.map((variant) => [variant.id, variant]));

  return rawItems.map((item) => {
    const variantId = normalizeText(item.variantId);
    const variant = variantsById.get(variantId);
    if (!variant) throw new Error("Одна из выбранных позиций больше не существует.");

    const quantity = positiveInteger(item.quantity);
    const price = positiveInteger(item.price, variant.price);

    return {
      productId: variant.productId,
      variantId: variant.id,
      title: variant.title,
      productTitle: variant.product.name,
      brand: variant.product.brand,
      sku: variant.sku,
      memory: variant.memory,
      color: variant.color,
      sim: variant.sim,
      image: variant.images[0] || variant.product.image || variant.product.images[0] || "",
      quantity,
      price,
    };
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getAuthSession();
    if (session?.role !== "admin" || !canAccessAdminSection(session, "orders")) {
      return NextResponse.json({ ok: false, error: "Недостаточно прав." }, { status: 403 });
    }

    const currentAdmin = session.login
      ? await prisma.adminUser.findUnique({
          where: { login: session.login },
          select: { id: true, name: true, login: true, isActive: true },
        })
      : null;

    if (currentAdmin && !currentAdmin.isActive) {
      return NextResponse.json(
        { ok: false, error: "Учётная запись сотрудника отключена." },
        { status: 403 },
      );
    }

    const { id } = await params;
    const body = (await request.json()) as UpdateBody;
    const isFullEdit = Array.isArray(body.items);

    const foundOrder = await prisma.order.findFirst({
      where: { OR: [{ id }, { publicId: id }] },
      include: { funnelStage: { include: { funnel: { select: { name: true } } } } },
    });

    if (!foundOrder) {
      return NextResponse.json({ ok: false, error: "Заявка не найдена." }, { status: 404 });
    }
    const order = foundOrder;

    const workflow = await getOrderWorkflowSettings();
    const adminName = currentAdmin?.name || currentAdmin?.login || session.name || session.login || "Менеджер";
    const previousStage = order.funnelStage;
    const previousStatus = previousStage?.id ?? order.status;
    const previousLabel = previousStage?.label ?? getOrderStatusLabel(order.status, order.deliveryType, workflow);
    const orderVersion = { id: order.id, status: order.status, deliveryType: order.deliveryType, funnelStageId: order.funnelStageId ?? null };

    if (body.expectedStatus !== undefined || body.moveToFunnel !== undefined) {
      if (body.expectedStatus !== previousStatus) {
        return NextResponse.json({ error: "Заказ уже перемещён. Доска будет обновлена." }, { status: 409 });
      }

      const requestedStatus = normalizeText(body.status);
      const sourceFunnel = previousStage?.funnelId ?? standardFunnel;
      const targetFunnel = body.moveToFunnel === undefined ? sourceFunnel : normalizeText(body.moveToFunnel);
      if (requestedStatus === previousStatus && targetFunnel === sourceFunnel) {
        return NextResponse.json({ ok: true, status: previousStatus });
      }

      const target = targetFunnel === standardFunnel ? null : await prisma.orderFunnelStage.findFirst({
        where: { id: requestedStatus, funnelId: targetFunnel, active: true },
        include: { funnel: { select: { name: true } } },
      });
      const standardAvailable = targetFunnel === standardFunnel &&
        getStatusesForDelivery(order.deliveryType, workflow).some(option => option.id === requestedStatus && option.active);
      if (!target && !standardAvailable) {
        return NextResponse.json({ error: "Этот этап недоступен. Выберите другой." }, { status: 400 });
      }

      const nextLabel = target?.label ?? getOrderStatusLabel(requestedStatus, order.deliveryType, workflow);
      const movedToOtherFunnel = targetFunnel !== sourceFunnel;
      const from = movedToOtherFunnel ? `${previousStage?.funnel.name ?? "Основная"} / ${previousLabel}` : previousLabel;
      const to = movedToOtherFunnel ? `${target?.funnel.name ?? "Основная"} / ${nextLabel}` : nextLabel;

      await prisma.order.update({
        where: orderVersion,
        data: {
          status: target?.orderStatus ?? requestedStatus,
          ...(previousStage || target ? { funnelStageId: target?.id ?? null } : {}),
          changes: { create: {
            adminId: currentAdmin?.id,
            adminName,
            action: movedToOtherFunnel ? "Заказ перемещён в другую воронку" : "Изменён статус заявки",
            details: `Статус: ${from} → ${to}`,
          } },
        },
        select: { id: true },
      });
      return NextResponse.json({ ok: true, status: requestedStatus });
    }

    if (body.expectedFunnelStageId !== undefined && body.expectedFunnelStageId !== (order.funnelStageId ?? null)) {
      return NextResponse.json({ error: "Этап заказа изменился. Обновите страницу перед сохранением." }, { status: 409 });
    }

    const deliveryType =
      body.deliveryType === "pickup"
        ? "pickup"
        : body.deliveryType === "courier"
          ? "courier"
          : order.deliveryType;
    const deliveryChanged = deliveryType !== order.deliveryType;

    const requestedStatus = normalizeText(body.status);
    let nextStatus = order.status;
    let nextStage = previousStage;
    if (previousStage) {
      if (requestedStatus && requestedStatus !== previousStage.id) {
        nextStage = await prisma.orderFunnelStage.findFirst({
          where: { id: requestedStatus, funnelId: previousStage.funnelId, active: true },
          include: { funnel: { select: { name: true } } },
        });
        if (!nextStage) return NextResponse.json({ error: "Этот этап больше недоступен. Обновите заказ." }, { status: 409 });
        nextStatus = nextStage.orderStatus;
      }
    } else {
      const available = getStatusesForDelivery(deliveryType, workflow);
      if (available.some(status => status.id === requestedStatus && status.active)) nextStatus = requestedStatus;
      const currentExists = available.some(status => status.id === nextStatus && (status.active || status.id === order.status));
      if ((deliveryChanged && workflow.resetStatusOnDeliveryChange) || !currentExists) {
        nextStatus = getDefaultOrderStatus(deliveryType, workflow);
      }
    }

    const nextAddress =
      deliveryType === "courier"
        ? normalizeText(body.address) || (!deliveryChanged ? order.address : "")
        : "";
    const nextPickupPoint =
      deliveryType === "pickup"
        ? normalizeText(body.pickupPoint) || (!deliveryChanged ? order.pickupPoint : "")
        : "";

    if (deliveryType === "courier" && !nextAddress) {
      return NextResponse.json({ ok: false, error: "Укажи адрес доставки." }, { status: 400 });
    }
    if (deliveryType === "pickup" && !nextPickupPoint) {
      return NextResponse.json(
        { ok: false, error: "Укажи ПВЗ или точку самовывоза." },
        { status: 400 },
      );
    }

    const customerName = isFullEdit ? normalizeText(body.customerName) : order.customerName;
    const phone = isFullEdit ? normalizeText(body.phone) : order.phone;
    const email = isFullEdit ? normalizeText(body.email).toLowerCase() : order.email;

    if (!customerName || !phone) {
      return NextResponse.json(
        { ok: false, error: "Укажи имя и телефон клиента." },
        { status: 400 },
      );
    }


    const preparedItems = isFullEdit ? await prepareItems(body.items as DraftItem[]) : null;
    const subtotal = preparedItems
      ? preparedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
      : order.subtotal || order.total;

    const deliveryFee = deliveryType === "pickup" ? 0 : isFullEdit && body.deliveryFee !== undefined ? body.deliveryFee === null || body.deliveryFee === "" ? null : Number(body.deliveryFee) : order.deliveryFee;
    if(deliveryFee !== null && (!Number.isSafeInteger(deliveryFee) || deliveryFee < 0 || deliveryFee > 1000000)) return NextResponse.json({error:"Проверьте стоимость доставки."},{status:400});
    const deliveryCarrier = deliveryType === "pickup" ? "pickup" : isFullEdit && body.deliveryCarrier !== undefined ? body.deliveryCarrier === "cdek" ? "cdek" : "courier" : order.deliveryCarrier === "cdek" ? "cdek" : "courier";
    const statusChanged = nextStatus !== order.status || nextStage?.id !== previousStage?.id;
    const details: string[] = [];

    if (deliveryChanged) {
      details.push(
        `Способ получения: ${order.deliveryType === "pickup" ? "самовывоз" : "курьер"} → ${
          deliveryType === "pickup" ? "самовывоз" : "курьер"
        }`,
      );
    }
    if (statusChanged) {
      const nextLabel = nextStage?.label ?? getOrderStatusLabel(nextStatus, deliveryType, workflow);
      details.push(`Статус: ${previousLabel} → ${nextLabel}`);
    }
    if (isFullEdit) {
      details.push(`Обновлены данные заявки и товары: ${preparedItems?.length ?? 0} поз.`);
    }

    async function saveOrder(tx: Prisma.TransactionClient) {
      let customerId = order.customerId;
      if (isFullEdit) {
        const requestedCustomerId = normalizeText(body.customerId);
        const existingCustomer = requestedCustomerId
          ? await tx.customer.findUnique({ where: { id: requestedCustomerId } })
          : await tx.customer.findFirst({ where: { phone } });
        const nameParts = customerName.split(/\s+/).filter(Boolean);

        const savedCustomer = existingCustomer
          ? await tx.customer.update({
              where: { id: existingCustomer.id },
              data: {
                name: nameParts[0] || customerName,
                lastName: nameParts.slice(1).join(" "),
                phone,
                email,
              },
            })
          : await tx.customer.create({
              data: {
                name: nameParts[0] || customerName,
                lastName: nameParts.slice(1).join(" "),
                phone,
                email,
              },
            });

        customerId = savedCustomer.id;
      }


      return tx.order.update({
        where: orderVersion,
        data: {
          customerId,
          customerName,
          phone,
          email,
          status: nextStatus,
          ...(nextStage && { funnelStageId: nextStage.id }),
          deliveryType,
          deliveryFee, deliveryCarrier,
          deliveryZone: deliveryType === "pickup" || deliveryCarrier !== order.deliveryCarrier ? "" : order.deliveryZone,
          total: preparedItems ? subtotal + (deliveryFee ?? 0) : order.total - (order.deliveryFee ?? 0) + (deliveryFee ?? 0),
          address: nextAddress,
          pickupPoint: nextPickupPoint,
          paymentMethod:
            isFullEdit && normalizeText(body.paymentMethod)
              ? normalizeText(body.paymentMethod)
              : order.paymentMethod,
          comment: typeof body.comment === "string" ? body.comment.trim() : order.comment,
          managerComment:
            isFullEdit && typeof body.managerComment === "string"
              ? body.managerComment.trim()
              : order.managerComment,
          ...(preparedItems
            ? {
                subtotal,
                statusDiscount: 0,
                promoDiscount: 0,
                promoCode: "",
                discountTotal: 0,
                total: subtotal + (deliveryFee ?? 0),
                items: {
                  deleteMany: {},
                  create: preparedItems,
                },
              }
            : {}),
          ...(statusChanged
            ? {
                assignedToId: currentAdmin?.id ?? order.assignedToId,
                assignedToName: adminName,
              }
            : {}),
          changes: {
            create: {
              adminId: currentAdmin?.id,
              adminName,
              action: statusChanged
                ? "Изменён статус заявки"
                : deliveryChanged
                  ? "Изменён способ получения"
                  : isFullEdit
                    ? "Отредактирована заявка"
                    : "Заявка обновлена",
              details: details.join(". "),
            },
          },
        },
      });
    }

    const updatedOrder = isFullEdit ? await prisma.$transaction(saveOrder) : await saveOrder(prisma);

    return NextResponse.json({ ok: true, order: updatedOrder });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ ok: false, error: "Заявка изменилась. Обновите страницу и повторите." }, { status: 409 });
    }
    console.error("Order update error", error);

    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Не удалось обновить заявку." },
      { status: 500 },
    );
  }
}
