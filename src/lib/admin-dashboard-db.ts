import { adminTimeZone, getAdminDayStart } from "@/lib/admin-date";
import { prisma } from "@/lib/db";
import { getSupportTopic } from "@/lib/support-topics";

export type AdminDashboardMetric = {
  kind: "models" | "stock" | "orders" | "amount";
  label: string;
  value: string;
};

export type AdminDashboardAction = {
  title: string;
  text: string;
  time: string;
  href: string;
  createdAt: Date;
};

export type AdminDashboardData = {
  metrics: AdminDashboardMetric[];
  recentActions: AdminDashboardAction[];
};

function formatCount(value: number) {
  return value.toLocaleString("ru-RU");
}

function formatMoney(value: number) {
  return `${value.toLocaleString("ru-RU")} ₽`;
}

function formatActionTime(date: Date) {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60_000));

  if (diffMinutes < 1) {
    return "только что";
  }

  if (diffMinutes < 60) {
    return `${diffMinutes} мин назад`;
  }

  const diffHours = Math.floor(diffMinutes / 60);

  if (diffHours < 24) {
    return `${diffHours} ч назад`;
  }

  return date.toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "short",
    timeZone: adminTimeZone,
  });
}

function orderStatusLabel(status: string) {
  const labels: Record<string, string> = {
    new: "новая",
    confirming: "подтверждение",
    in_work: "в работе",
    ready: "готова",
    completed: "завершена",
    cancelled: "отменена",
  };

  return labels[status] ?? status;
}

function supportStatusLabel(status: string) {
  const labels: Record<string, string> = {
    new: "новое",
    in_work: "в работе",
    waiting_client: "ждёт клиента",
    closed: "закрыто",
  };

  return labels[status] ?? status;
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const today = getAdminDayStart();

  const [
    productsCount,
    variantsCount,
    ordersTodayCount,
    revenueAggregate,
    products,
    variants,
    orders,
    supportRequests,
    customers,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.productVariant.count(),
    prisma.order.count({ where: { createdAt: { gte: today } } }),
    prisma.order.aggregate({
      _sum: { total: true },
      where: { status: { not: "cancelled" } },
    }),
    prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        name: true,
        slug: true,
        brand: true,
        createdAt: true,
      },
    }),
    prisma.productVariant.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        sku: true,
        title: true,
        price: true,
        stock: true,
        createdAt: true,
        product: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        publicId: true,
        customerName: true,
        total: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.supportRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        publicId: true,
        topic: true,
        clientName: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.customer.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        name: true,
        lastName: true,
        phone: true,
        createdAt: true,
      },
    }),
  ]);

  const recentActions: AdminDashboardAction[] = [
    ...orders.map((order) => ({
      title: "Поступил заказ",
      text: `${order.publicId} · ${order.customerName || "клиент"} · ${formatMoney(order.total)} · ${orderStatusLabel(order.status)}`,
      time: formatActionTime(order.createdAt),
      href: `/nz-console/orders/${order.id}`,
      createdAt: order.createdAt,
    })),
    ...supportRequests.map((request) => ({
      title: "Обращение в поддержку",
      text: `${request.publicId} · ${getSupportTopic(request.topic).shortTitle} · ${request.clientName || "клиент"} · ${supportStatusLabel(request.status)}`,
      time: formatActionTime(request.createdAt),
      href: `/nz-console/support/${request.id}`,
      createdAt: request.createdAt,
    })),
    ...products.map((product) => ({
      title: "Создана карточка",
      text: `${product.brand} · ${product.name}`,
      time: formatActionTime(product.createdAt),
      href: `/nz-console/products/${product.slug}`,
      createdAt: product.createdAt,
    })),
    ...variants.map((variant) => ({
      title: "Добавлена позиция",
      text: `${variant.product.name} · ${variant.title} · ${formatMoney(variant.price)} · ${variant.stock} шт.`,
      time: formatActionTime(variant.createdAt),
      href: `/nz-console/positions/${variant.sku}`,
      createdAt: variant.createdAt,
    })),
    ...customers.map((customer) => ({
      title: "Новый клиент",
      text: `${customer.name} ${customer.lastName}`.trim() || customer.phone,
      time: formatActionTime(customer.createdAt),
      href: `/nz-console/users/${customer.id}`,
      createdAt: customer.createdAt,
    })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 7);

  return {
    metrics: [
      { kind: "models", label: "Модели в каталоге", value: formatCount(productsCount) },
      { kind: "stock", label: "Комплектации", value: formatCount(variantsCount) },
      { kind: "orders", label: "Заказы сегодня", value: formatCount(ordersTodayCount) },
      { kind: "amount", label: "Сумма заказов", value: formatMoney(revenueAggregate._sum.total ?? 0) },
    ],
    recentActions,
  };
}
