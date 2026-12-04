import Link from "next/link";
import Form from "next/form";
import { OrderBoard } from "@/components/admin/order-board";
import { StoreIcon } from "@/components/store-icon";
import "./orders-workspace.css";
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
import {
  getCombinedOrderStatuses,
  getOrderStatusClass,
  getOrderStatusLabel,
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
  const now = new Date();

  if (filter === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  if (filter === "week") {
    const start = new Date(now);
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  if (filter === "month") {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  return null;
}

function orderMatchesBaseFilters(
  order: Awaited<ReturnType<typeof getAdminOrders>>[number],
  filters: { query: string; date: DateFilter },
  workflow: OrderWorkflowSettings,
) {
  const normalizedQuery = filters.query.trim().toLowerCase();

  if (normalizedQuery) {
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
      getOrderStatusLabel(order.status, order.deliveryType, workflow),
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

function orderMatchesStatus(
  order: Awaited<ReturnType<typeof getAdminOrders>>[number],
  status: OrderStatusFilter,
) {
  if (status === "all") {
    return true;
  }

  return order.status === status;
}

function getTabCount(
  orders: Awaited<ReturnType<typeof getAdminOrders>>,
  status: OrderStatusFilter,
) {
  if (status === "all") {
    return orders.length;
  }

  return orders.filter((order) => order.status === status).length;
}

function createOrdersHref(params: {
  query: string;
  status: OrderStatusFilter;
  date: DateFilter;
  responsible: ResponsibleFilter;
  view?: OrderView;
}) {
  const queryParams = new URLSearchParams();

  if (params.query.trim()) {
    queryParams.set("q", params.query.trim());
  }

  if (params.view === "board") queryParams.set("view", "board");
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
  const [allOrders, metrics, session, workflow] = await Promise.all([
    getAdminOrders(),
    getOrderMetrics(),
    getAuthSession(),
    getOrderWorkflowSettings(),
  ]);
  const currentAdmin = session?.login
    ? await prisma.adminUser.findUnique({
        where: { login: session.login },
        select: { id: true, name: true },
      })
    : null;

  const configuredStatuses = getCombinedOrderStatuses(workflow);
  const statusTabs: Array<{ label: string; value: string }> = [
    { label: "Все", value: "all" },
    ...configuredStatuses,
  ];
  const view: OrderView = readParam(rawParams.view) === "board" ? "board" : "list";
  const requestedStatus = view === "board" ? "all" : readParam(rawParams.status);
  const selectedStatus = configuredStatuses.some(
    (status) => status.value === requestedStatus,
  )
    ? requestedStatus
    : "all";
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
    if (selectedResponsible === "unassigned") return !order.assignedToId;
    if (selectedResponsible === "mine")
      return Boolean(
        currentAdmin?.id && order.assignedToId === currentAdmin.id,
      );
    return true;
  });
  const orders = responsibleOrders.filter((order) =>
    orderMatchesStatus(order, selectedStatus),
  );

  const filters = { query: searchQuery, status: selectedStatus, date: selectedDate, responsible: selectedResponsible };
  const listColumns = ["Заявка", "Клиент", "Товары", "Сумма", "Получение", "Статус", "Ответственный"];

  return (
    <main className="admin-orders-workspace">
      <div>
        <section className="admin-page-heading admin-orders-heading" aria-labelledby="orders-title">
          <h1 id="orders-title">Заявки</h1>
          <div className="admin-orders-heading-actions">
            {canManageOrderSettings && <Link href="/nz-console/orders/settings" className="admin-secondary-button">Настройки заявок</Link>}
            <Link href="/catalog" className="admin-secondary-button">Создать через сайт</Link>
            <Link href="/nz-console/orders/new" className="admin-primary-button"><StoreIcon name="plus" />Создать заявку</Link>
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
            {view === "list" && <span className="admin-orders-result-count">Найдено: {orders.length}</span>}
          </div>

          <Form className="admin-orders-filter" action="/nz-console/orders" prefetch={false} key={createOrdersHref({ ...filters, view })}>
            {view === "board" ? <input type="hidden" name="view" value="board" /> : <input type="hidden" name="status" value={selectedStatus} />}
            <label className="admin-orders-search">
              <span className="sr-only">Поиск по заявкам</span>
              <StoreIcon name="search" />
              <input name="q" defaultValue={searchQuery} placeholder="Клиент, номер заявки или SKU" />
            </label>
            <select name="date" aria-label="Период" defaultValue={selectedDate}>
              {dateOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <select name="responsible" aria-label="Ответственный" defaultValue={selectedResponsible}>
              <option value="all">Все ответственные</option>
              <option value="mine">Мои заявки</option>
              <option value="unassigned">Без ответственного</option>
            </select>
            <button type="submit" className="admin-secondary-button">Применить</button>
            {(searchQuery || selectedStatus !== "all" || selectedDate !== "all" || selectedResponsible !== "all") && (
              <Link href={createOrdersHref({ query: "", status: "all", date: "all", responsible: "all", view })} className="admin-orders-reset" prefetch={false}>Сбросить</Link>
            )}
          </Form>
        </section>

        {view === "board" ? (
          <OrderBoard workflow={workflow} orders={orders.map(order => ({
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
            status: order.status,
          }))} />
        ) : (
          <>
            <nav className="admin-order-filters" aria-label="Фильтр по статусу">
              {statusTabs.map(tab => (
                <Link key={tab.value} href={createOrdersHref({ ...filters, status: tab.value })} prefetch={false} aria-current={tab.value === selectedStatus ? "page" : undefined}>
                  {tab.label}<span>{getTabCount(responsibleOrders, tab.value)}</span>
                </Link>
              ))}
            </nav>
            <section className="admin-order-list" aria-label="Список заявок">
              <div className="admin-order-list-head" aria-hidden="true">{listColumns.map(label => <span key={label}>{label}</span>)}</div>
              {orders.length === 0 && <p className="admin-orders-empty">По текущим фильтрам заявок нет.</p>}
              {orders.map(order => (
                <article className="admin-order-list-row" key={order.id}>
                  <div><Link className="admin-order-number" href={`/nz-console/orders/${encodeURIComponent(order.publicId)}`} prefetch={false}>{order.publicId}</Link><small>{formatAdminDate(order.createdAt)}</small></div>
                  <div><strong>{order.customerName}</strong><small>{order.phone}</small>{order.email && <small>{order.email}</small>}</div>
                  <div><strong>{order.items.map(item => `${item.title} × ${item.quantity}`).join(", ") || "Без товаров"}</strong>{order.items[0]?.sku && <small>{order.items[0].sku}</small>}</div>
                  <div><strong>{formatAdminPrice(order.total)}</strong></div>
                  <div>{getDeliveryLabel(order.deliveryType)}</div>
                  <div><span className={`inline-flex rounded-full border px-3 py-1 text-xs ${getOrderStatusClass(order.status, workflow, order.deliveryType)}`}>{getOrderStatusLabel(order.status, order.deliveryType, workflow)}</span></div>
                  <div>{order.assignedToName || "Не назначен"}</div>
                </article>
              ))}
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
