import Link from "next/link";
import { notFound } from "next/navigation";

import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { OrderFunnelTransfer } from "@/components/admin/order-funnel-transfer";
import { getOrderFunnels } from "@/lib/order-funnels-db";
import { workflowForFunnel, standardFunnel } from "@/lib/order-funnels";
import "../order-funnels.css";
import { getOrderWorkflowSettings } from "@/lib/order-workflow-db";
import { describeOrderSource, readOrderAttribution } from "@/lib/order-attribution";

import { OrderChatButton } from "@/components/admin/order-chat-button";
import { OrderEditorForm } from "@/components/admin/order-editor-form";
import {
  formatAdminDate,
  formatAdminPrice,
  getAdminOrder,
  getDeliveryLabel,
  getOrderEditorOptions,
  getOrderStatusClass,
  getOrderStatusLabel,
} from "@/lib/admin-orders-db";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [order, options, workflow, session, funnels] = await Promise.all([
    getAdminOrder(id),
    getOrderEditorOptions(),
    getOrderWorkflowSettings(),
    getAuthSession(),
    getOrderFunnels(),
  ]);
  if (!order) notFound();
  const attribution = readOrderAttribution(order.attribution);
  const source = describeOrderSource(attribution);
  const funnel = funnels.find(item => item.id === order.funnelStage?.funnelId);
  const currentWorkflow = funnel ? workflowForFunnel(funnel) : workflow;
  const currentStage = order.funnelStageId ?? order.status;

  const currentAdmin = session?.login
    ? await prisma.adminUser.findUnique({
        where: { login: session.login },
        select: { id: true, name: true, login: true },
      })
    : null;

  const deliveryValue = order.deliveryType === "pickup"
    ? order.pickupPoint || "ПВЗ не указан"
    : order.address || "Адрес не указан";
  const discountData = order as typeof order & {
    subtotal?: number;
    statusDiscount?: number;
    promoDiscount?: number;
    promoCode?: string;
    discountTotal?: number;
  };

  return (
    <main className="min-h-screen bg-[#020814] px-4 py-5 text-white sm:px-6 sm:py-6">
      <div className="mx-auto max-w-[1500px]">
        <header className="flex min-h-[76px] items-center justify-between rounded-2xl border border-white/10 bg-white/[0.035] px-5">
          <Link href="/nz-console" className="text-xl font-bold">Quantumm Console</Link>
          <div className="hidden text-sm text-white/50 md:block">Заявка · {order.publicId}</div>
          <div className="flex items-center gap-2">
            <Link href={`/nz-console/orders/${order.publicId}/edit`} className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold hover:bg-blue-500">Редактировать</Link>
            <Link href="/nz-console/orders" className="rounded-xl border border-white/10 px-4 py-3 text-sm">К заявкам</Link>
          </div>
        </header>

        <section className="mt-8 grid gap-5 lg:grid-cols-[1fr_360px]">
          <div className="rounded-[30px] border border-white/10 bg-white/[0.035] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-400">Заявка</div>
                <h1 className="mt-2 text-4xl font-bold sm:text-5xl">{order.publicId}</h1>
                <p className="mt-2 text-sm text-white/45">Создана: {formatAdminDate(order.createdAt)}</p>
                <p className="mt-1 text-sm text-white/55">Воронка · {funnel?.name ?? "Основная"}</p>
              </div>
              <span className={`rounded-full border px-4 py-2 text-sm ${getOrderStatusClass(currentStage, currentWorkflow, order.deliveryType)}`}>
                {getOrderStatusLabel(currentStage, order.deliveryType, currentWorkflow)}
              </span>
            </div>

            <div className="mt-7 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <InfoCard label="Клиент" value={order.customerName} hint={order.phone} />
              <InfoCard label="Получение" value={order.deliveryCarrier === "cdek" ? "СДЭК" : getDeliveryLabel(order.deliveryType)} hint={deliveryValue} />
              <InfoCard label="Ответственный" value={order.assignedToName || "Не назначен"} />
              <InfoCard
                label="Сумма"
                value={formatAdminPrice(order.total)}
                hint={
                  discountData.discountTotal
                    ? `До скидок: ${formatAdminPrice(discountData.subtotal || order.total)}`
                    : undefined
                }
              />
              {discountData.discountTotal ? (
                <InfoCard
                  label="Скидки"
                  value={`−${formatAdminPrice(discountData.discountTotal)}`}
                  hint={
                    discountData.promoCode
                      ? `Промокод: ${discountData.promoCode}`
                      : discountData.statusDiscount
                        ? "Скидка по статусу клиента"
                        : undefined
                  }
                />
              ) : null}
            </div>
          </div>

          <div className="rounded-[30px] border border-white/10 bg-white/[0.035] p-6">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-400">Связь с клиентом</div>
            <h2 className="mt-2 text-2xl font-bold">Чат по заявке</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/45">
              Создаёт или открывает диалог, привязанный именно к этой заявке.
            </p>
            <div className="mt-5"><OrderChatButton orderId={order.publicId} /></div>
            {order.supportRequests[0] ? (
              <Link href={`/nz-console/support/${order.supportRequests[0].publicId}`} className="mt-3 block text-center text-sm text-blue-400">
                Открыть существующий чат {order.supportRequests[0].publicId}
              </Link>
            ) : null}
            <div className="mt-4"><OrderFunnelTransfer key={currentStage} order={{ id: order.id, status: currentStage, orderStatus: order.status, deliveryType: order.deliveryType, funnelId: funnel?.id ?? standardFunnel }}
              funnels={funnels} standardWorkflow={workflow} /></div>
          </div>
        </section>

        <section className="mt-6 rounded-[30px] border border-white/10 bg-white/[0.035] p-6 sm:p-7">
          <h2 className="text-2xl font-bold">Откуда пришёл клиент</h2>
          {attribution?.kind === "storefront" ? (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {([["Первый переход", attribution.first], ["Последний переход", attribution.last]] as const).map(([label, visit]) => {
                const visitSource = describeOrderSource({ kind: "storefront", first: visit, last: visit });
                return <div key={label} className="min-w-0 rounded-2xl border border-white/10 bg-black/20 p-4">
                  <h3 className="mb-2 text-sm text-white/60">{label}</h3>
                  <p className="break-all font-semibold">{visitSource.label}</p>
                  <dl className="mt-2 grid gap-1 break-all text-sm text-white/70">
                    {[["Страница входа", visit.landing], ["Сайт перехода", visit.referrer], ["utm_source", visit.source], ["utm_medium", visit.medium], ["utm_campaign", visit.campaign], ["utm_content", visit.content], ["utm_term", visit.term]].filter(([, value]) => value).map(([key, value]) =>
                      <div key={key}><dt className="inline text-white/55">{key} </dt><dd className="inline">{value}</dd></div>
                    )}
                  </dl>
                </div>;
              })}
            </div>
          ) : <p className="mt-2 text-white/60">{source.label}</p>}
        </section>

        <section className="mt-6">
          <OrderEditorForm
            mode="edit"
            customers={options.customers}
            positions={options.positions}
            staff={options.staff}
            workflow={currentWorkflow}
            defaultAssigneeId={currentAdmin?.id || ""}
            defaultAssigneeName={currentAdmin?.name || currentAdmin?.login || session?.name || session?.login || ""}
            initialOrder={{
              publicId: order.publicId,
              customerId: order.customerId || "",
              customerName: order.customerName,
              phone: order.phone,
              email: order.email,
              deliveryType: order.deliveryType,
              address: order.address,
              pickupPoint: order.pickupPoint,
              paymentMethod: order.paymentMethod,
              deliveryFee: order.deliveryFee, deliveryCarrier: order.deliveryCarrier, deliveryZone: order.deliveryZone,
              status: currentStage,
              funnelStageId: order.funnelStageId,
              comment: order.comment,
              managerComment: order.managerComment,
              assignedToId: order.assignedToId || "",
              items: order.items.map((item) => ({
                variantId:
                  item.variantId || options.positions.find((position) => position.sku === item.sku)?.id || "",
                quantity: item.quantity,
                price: item.price,
              })),
            }}
          />
        </section>

        <section className="mt-6 rounded-[30px] border border-white/10 bg-white/[0.035] p-6 sm:p-7">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-400">История</div>
          <h2 className="mt-2 text-3xl font-bold">Журнал изменений</h2>
          <div className="mt-5 grid gap-3">
            {order.changes.map((change) => (
              <div key={change.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold">{change.action}</div>
                  <div className="text-xs text-white/40">{formatAdminDate(change.createdAt)}</div>
                </div>
                <div className="mt-1 text-sm text-white/55">{change.adminName}</div>
                {change.details ? <div className="mt-2 text-sm text-white/70">{change.details}</div> : null}
              </div>
            ))}
            {!order.changes.length ? <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-white/40">Изменений пока нет.</div> : null}
          </div>
        </section>
      </div>
    </main>
  );
}

function InfoCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><div className="text-xs uppercase tracking-[0.16em] text-white/40">{label}</div><div className="mt-2 font-bold">{value}</div>{hint ? <div className="mt-1 text-sm text-white/45">{hint}</div> : null}</div>;
}
