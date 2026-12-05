import { getAdminDayStart } from "@/lib/admin-date";
import Link from "next/link";
import Form from "next/form";
import { OrderBoard } from "@/components/admin/order-board";
import { StoreIcon } from "@/components/store-icon";
import "./orders-workspace.css";
import "./order-funnels.css";
import { getOrderFunnels } from "@/lib/order-funnels-db";
import { standardFunnel, workflowForFunnel } from "@/lib/order-funnels";
import { canAccessAdminSection } from "@/lib/admin-access";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  formatAdminDate,
  formatAdminPrice,
  getAdminOrders,
  getDeliveryLabel,
  getOrderMetrics,
} from "@/lib/admin-orders-db";
import { getOrderWorkflowSettings } from "@/lib/order-workflow-db";
import { describeOrderSource } from "@/lib/order-attribution";
import {
  getCombinedOrderStatuses,
  getOrderStatusClass,
  getOrderStatusLabel,
  getOrderStatusOptions,
  type OrderWorkflowSettings,
} from "@/lib/order-status";

export const dynamic = "force-dynamic";

type OrderStatusFilter = string;
type OrderView = "list" | "board";
type DateFilter = "all" | "today" | "week" | "month";
type ResponsibleFilter = "all" | "mine" | "unassigned";

type SearchParams = {
  q?: string | string[];
  status?: string | string[];
  date?: string | string[];
  responsible?: string | string[];
  view?: string | string[];
  funnel?: string | string[];
};

type AdminOrdersPageProps = {
  searchParams?: Promise<SearchParams>;
};

const dateOptions: Array<{ label: string; value: DateFilter }> = [
  { label: "За всё время", value: "all" },
  { label: "Сегодня", value: "today" },
  { label: "7 дней", value: "week" },
  { label: "30 дней", value: "month" },
];

function readParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

function normalizeDateFilter(value: string): DateFilter {
  if (value === "today" || value === "week" || value === "month") {
    return value;
  }

  return "all";
}

function normalizeResponsibleFilter(value: string): ResponsibleFilter {
  if (value === "mine" || value === "unassigned") return value;
  return "all";
}

function getDateStart(filter: DateFilter) {
  if (filter === "all") return null;
  const offsets = { today: 0, week: 7, month: 30 };
  return getAdminDayStart(offsets[filter]);
}

function orderMatchesBaseFilters(
  order: Awaited<ReturnType<typeof getAdminOrders>>[number],
  filters: { query: string; date: DateFilter },
  workflow: OrderWorkflowSettings,
) {
  const normalizedQuery = filters.query.trim().toLowerCase();

  if (normalizedQuery) {
    const source = describeOrderSource(order.attribution);
    const itemsText = order.items
      .map((item) =>
        [
          item.title,
          item.productTitle,
          item.sku,
          item.brand,
          item.memory,
          item.color,
          item.sim,
        ].join(" "),
      )
      .join(" ");

    const searchableText = [
      order.publicId,
      order.customerName,
      order.phone,
      order.email,
      order.address,
      order.pickupPoint,
      order.assignedToName,
      getDeliveryLabel(order.deliveryType),
      order.funnelStage?.label ?? getOrderStatusLabel(order.status, order.deliveryType, workflow),
      order.funnelStage?.funnel.name,
      source.label,
      source.campaign,
      itemsText,
    ]
      .join(" ")
      .toLowerCase();

    if (!searchableText.includes(normalizedQuery)) {
      return false;
    }
  }

  const dateStart = getDateStart(filters.date);

  if (dateStart && order.createdAt < dateStart) {
    return false;
  }

  return true;
}

function createOrdersHref(params: {
  query: string;
  status: OrderStatusFilter;
  date: DateFilter;
  responsible: ResponsibleFilter;
  view?: OrderView;
  funnel?: string;
}) {
  const queryParams = new URLSearchParams();

  if (params.query.trim()) {
    queryParams.set("q", params.query.trim());
  }

  if (params.view === "board") queryParams.set("view", "board");
  if (params.funnel) queryParams.set("funnel", params.funnel);
  if (params.status !== "all" && params.view !== "board") {
    queryParams.set("status", params.status);
  }

  if (params.date !== "all") queryParams.set("date", params.date);
  if (params.responsible !== "all")
    queryParams.set("responsible", params.responsible);

  const queryString = queryParams.toString();
  return queryString
    ? `/nz-console/orders?${queryString}`
    : "/nz-console/orders";
}

export default async function AdminOrdersPage({
  searchParams,
}: AdminOrdersPageProps) {
  const rawParams = (await searchParams) ?? {};
  const [allOrders, metrics, session, workflow, funnels] = await Promise.all([
    getAdminOrders(),
    getOrderMetrics(),
    getAuthSession(),
    getOrderWorkflowSettings(),
    getOrderFunnels(),
  ]);
  const currentAdmin = session?.login
    ? await prisma.adminUser.findUnique({
        where: { login: session.login },
        select: { id: true, name: true },
      })
    : null;

  const view: OrderView = readParam(rawParams.view) === "board" ? "board" : "list";
  const requestedFunnel = readParam(rawParams.funnel);
  const legacyFunnel = [standardFunnel, "courier", "pickup"].find(value => value === requestedFunnel);
  const customFunnel = funnels.find(funnel => funnel.id === requestedFunnel);
  const selectedFunnel = customFunnel?.id ?? legacyFunnel ?? (view === "board" ? standardFunnel : "");
  const deliveryKind = legacyFunnel === "pickup" || legacyFunnel === "courier" ? legacyFunnel : undefined;
  const boardWorkflow = customFunnel ? workflowForFunnel(customFunnel) : workflow;
  const configuredStatuses = deliveryKind
    ? getOrderStatusOptions(deliveryKind, boardWorkflow)
    : getCombinedOrderStatuses(boardWorkflow);
  const statusTabs = [{ label: "Все", value: "all" }, ...configuredStatuses.map(status =>
    !customFunnel && status.value === "completed" ? { ...status, label: "Готово" } : status,
  )];
  const requestedStatus = view === "board" ? "all" : readParam(rawParams.status);
  const selectedStatus = configuredStatuses.some(status => status.value === requestedStatus) ? requestedStatus : "all";
  const funnelChoices = [
    ...(view === "list" ? [{ id: "", name: "Все заказы" }] : []),
    { id: standardFunnel, name: "Основная" },
    { id: "courier", name: "Курьер" },
    { id: "pickup", name: "Самовывоз" },
    ...funnels,
  ];
  const statusForFilter = (order: (typeof allOrders)[number]) => customFunnel ? order.funnelStage?.id : order.status;
  const canManageOrderSettings = canAccessAdminSection(
    session,
    "order-settings",
  );

  const searchQuery = readParam(rawParams.q);
  const selectedDate = normalizeDateFilter(readParam(rawParams.date));
  const selectedResponsible = normalizeResponsibleFilter(
    readParam(rawParams.responsible),
  );

  const baseFilteredOrders = allOrders.filter((order) =>
    orderMatchesBaseFilters(
      order,
      {
        query: searchQuery,
        date: selectedDate,
      },
      workflow,
    ),
  );

  const responsibleOrders = baseFilteredOrders.filter((order) => {
    if (customFunnel && order.funnelStage?.funnelId !== customFunnel.id) return false;
    if (legacyFunnel || (view === "board" && !customFunnel)) {
      if (order.funnelStage || (deliveryKind && deliveryKind !== order.deliveryType)) return false;
    }
    if (selectedResponsible === "unassigned") return !order.assignedToId;
    if (selectedResponsible === "mine")
      return Boolean(
        currentAdmin?.id && order.assignedToId === currentAdmin.id,
      );
    return true;
  });
  const orders = responsibleOrders.filter((order) =>
    selectedStatus === "all" || statusForFilter(order) === selectedStatus,
  );

  const filters = { query: searchQuery, status: selectedStatus, date: selectedDate, responsible: selectedResponsible, funnel: selectedFunnel };
  const listColumns = ["Заявка", "Клиент", "Товары", "Сумма", "Получение", "Статус", "Ответственный"];
  const sources = new Map<string, { label: string; campaign: string; count: number }>();
  for (const order of orders) {
    const source = describeOrderSource(order.attribution);
    const key = JSON.stringify([source.label, source.campaign]);
    const existing = sources.get(key);
    if (existing) existing.count += 1;
    else sources.set(key, { ...source, count: 1 });
  }

  return (
    <main className="admin-orders-workspace">
      <div>
        <section className="admin-page-heading admin-orders-heading" aria-labelledby="orders-title">
          <div><h1 id="orders-title">Заказы</h1><p>Найдите заказ, назначьте ответственного или поменяйте статус на доске.</p></div>
          <div className="admin-orders-heading-actions">
            {canManageOrderSettings && <Link href="/nz-console/orders/settings" className="admin-secondary-button">Воронки и этапы</Link>}
            <Link href="/catalog" className="admin-secondary-button">Создать через витрину</Link>
            <Link href={customFunnel ? `/nz-console/orders/new?funnel=${customFunnel.id}` : "/nz-console/orders/new"} className="admin-primary-button"><StoreIcon name="plus" />Создать заказ</Link>
          </div>
        </section>

        <section className="admin-metrics admin-orders-metrics" aria-label="Сводка по заявкам">
          <MetricCard label="Всего заявок" value={String(metrics.total)} />
          <MetricCard label="Новые" value={String(metrics.new)} />
          <MetricCard label="В работе" value={String(metrics.inWork)} />
          <MetricCard label="Сумма сегодня" value={formatAdminPrice(metrics.todayTotal)} />
        </section>

        <section className="admin-orders-controls" aria-label="Вид и фильтры заявок">
          <div className="admin-orders-view-row">
            <nav className="admin-orders-view" aria-label="Вид заявок">
              <Link href={createOrdersHref({ ...filters, view: "list" })} aria-current={view === "list" ? "page" : undefined} prefetch={false}><StoreIcon name="menu" />Список</Link>
              <Link href={createOrdersHref({ ...filters, view: "board" })} aria-current={view === "board" ? "page" : undefined} prefetch={false}><StoreIcon name="grid" />Доска</Link>
            </nav>
            <span className="admin-orders-result-count">Найдено {orders.length}</span>
          </div>

          <nav className="admin-funnel-switch" aria-label="Воронки заказов">
            {funnelChoices.map(funnel => (
              <Link key={funnel.id} href={createOrdersHref({ ...filters, view, funnel: funnel.id, status: "all" })}
                aria-current={funnel.id === selectedFunnel ? "page" : undefined} prefetch={false}>{funnel.name}</Link>
            ))}
          </nav>
          <Form className="admin-orders-filter" action="/nz-console/orders" prefetch={false} key={createOrdersHref({ ...filters, view })}>
            {selectedFunnel && <input type="hidden" name="funnel" value={selectedFunnel} />}
            {view === "board" ? <input type="hidden" name="view" value="board" /> : <input type="hidden" name="status" value={selectedStatus} />}
            <label className="admin-orders-search">
              <span className="sr-only">Поиск по заявкам</span>
              <StoreIcon name="search" />
              <input name="q" defaultValue={searchQuery} placeholder="Клиент, номер, артикул или источник" />
            </label>
            <select name="date" aria-label="Период" defaultValue={selectedDate}>
              {dateOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <select name="responsible" aria-label="Ответственный" defaultValue={selectedResponsible}>
              <option value="all">Все ответственные</option>
              <option value="mine">Мои заявки</option>
              <option value="unassigned">Без ответственного</option>
            </select>
            <button type="submit" className="admin-primary-button">Применить</button>
            {(searchQuery || selectedStatus !== "all" || selectedDate !== "all" || selectedResponsible !== "all") && (
              <Link href={createOrdersHref({ query: "", status: "all", date: "all", responsible: "all", view, funnel: selectedFunnel })} className="admin-orders-reset" prefetch={false}>Сбросить</Link>
            )}
          </Form>
        </section>

        <details className="admin-orders-controls">
          <summary className="cursor-pointer p-1 font-semibold">Источники заказов</summary>
          <p className="mb-3 mt-2 text-sm text-muted">По текущим фильтрам. Источник определяется по последнему размеченному или внешнему переходу.</p>
          {sources.size ? (
            <table className="w-full text-left text-sm">
              <thead><tr><th scope="col" className="py-2">Источник</th><th scope="col" className="py-2">Кампания</th><th scope="col" className="py-2 text-right">Заказы</th></tr></thead>
              <tbody>
                {[...sources.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "ru")).map(source =>
                  <tr key={JSON.stringify([source.label, source.campaign])} className="border-t border-theme">
                    <td className="break-all py-2 pr-3">{source.label}</td>
                    <td className="break-all py-2 pr-3">{source.campaign || "—"}</td>
                    <td className="py-2 text-right">{source.count}</td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : <p className="py-2 text-sm">По текущим фильтрам заказов нет.</p>}
        </details>

        {view === "board" ? (
          <OrderBoard key={selectedFunnel} workflow={boardWorkflow} standardWorkflow={workflow} deliveryKind={deliveryKind} funnelId={selectedFunnel} funnels={funnels} orders={orders.map(order => ({
            id: order.id,
            number: order.publicId,
            date: formatAdminDate(order.createdAt),
            customer: order.customerName,
            item: order.items[0] ? `${order.items[0].title} × ${order.items[0].quantity}` : "Без товаров",
            additionalItems: Math.max(0, order.items.length - 1),
            total: formatAdminPrice(order.total),
            delivery: getDeliveryLabel(order.deliveryType),
            deliveryType: order.deliveryType,
            assignedTo: order.assignedToName,
            status: order.funnelStage?.id ?? order.status,
            orderStatus: order.status,
            funnelId: order.funnelStage?.funnelId ?? standardFunnel,
          }))} />
        ) : (
          <>
            <nav className="admin-order-filters" aria-label="Фильтр по статусу">
              {statusTabs.map(tab => (
                <Link key={tab.value} href={createOrdersHref({ ...filters, status: tab.value })} prefetch={false} aria-current={tab.value === selectedStatus ? "page" : undefined}>
                  {tab.label}<span>{tab.value === "all" ? responsibleOrders.length : responsibleOrders.filter(order => statusForFilter(order) === tab.value).length}</span>
                </Link>
              ))}
            </nav>
            <section className="admin-order-list" aria-label="Список заявок">
              <div className="admin-order-list-head" aria-hidden="true">{listColumns.map(label => <span key={label}>{label}</span>)}</div>
              {orders.length === 0 && <p className="admin-orders-empty">По текущим фильтрам заявок нет.</p>}
              {orders.map(order => {
                const source = describeOrderSource(order.attribution);
                return (
                <article className="admin-order-list-row" key={order.id}>
                  <div><Link className="admin-order-number" href={`/nz-console/orders/${encodeURIComponent(order.publicId)}`} prefetch={false}>{order.publicId}</Link><small>{formatAdminDate(order.createdAt)}</small><small className="break-all">{source.label}{source.campaign ? ` · ${source.campaign}` : ""}</small></div>
                  <div><strong>{order.customerName}</strong><small>{order.phone}</small>{order.email && <small>{order.email}</small>}</div>
                  <div><strong>{order.items.map(item => `${item.title} × ${item.quantity}`).join(", ") || "Без товаров"}</strong>{order.items[0]?.sku && <small>{order.items[0].sku}</small>}</div>
                  <div><span className="admin-narrow-label">Сумма</span><strong>{formatAdminPrice(order.total)}</strong></div>
                  <div><span className="admin-narrow-label">Получение</span>{getDeliveryLabel(order.deliveryType)}</div>
                  <div><span className={`inline-flex rounded-full border px-3 py-1 text-xs ${getOrderStatusClass(order.status, workflow, order.deliveryType)}`}>{order.funnelStage?.label ?? getOrderStatusLabel(order.status, order.deliveryType, workflow)}</span>{order.funnelStage && <small>{order.funnelStage.funnel.name}</small>}</div>
                  <div><span className="admin-narrow-label">Ответственный</span>{order.assignedToName || "Не назначен"}</div>
                </article>
                );
              })}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return <div className="admin-metric"><span>{label}</span><strong>{value}</strong></div>;
}
