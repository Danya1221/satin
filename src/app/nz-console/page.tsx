import Link from "next/link";
import { StoreIcon, type StoreIconName } from "@/components/store-icon";
import { getAdminDashboardData, type AdminDashboardMetric } from "@/lib/admin-dashboard-db";
import { adminTimeZone } from "@/lib/admin-date";
import { getCurrentAdminRoles } from "@/lib/admin-access";
import { allowedAdminNavigation } from "@/lib/admin-navigation";

export const dynamic = "force-dynamic";

const shortcuts = ["/nz-console/orders", "/nz-console/positions", "/nz-console/support", "/nz-console/products", "/nz-console/site-editor", "/nz-console/community"];
const metricDetails: Record<AdminDashboardMetric["kind"], { href: string; caption: string; icon: StoreIconName }> = {
  orders: { href: "/nz-console/orders?date=today", caption: "С начала дня по Москве", icon: "bag" },
  amount: { href: "/nz-console/orders", caption: "За всё время, без отменённых", icon: "card" },
  models: { href: "/nz-console/products", caption: "Все статусы", icon: "grid" },
  stock: { href: "/nz-console/positions", caption: "Все варианты товаров", icon: "tag" },
};

export default async function AdminDashboardPage() {
  const [dashboard, roles] = await Promise.all([getAdminDashboardData(), getCurrentAdminRoles()]);
  const navigation = allowedAdminNavigation(roles);
  const permitted = (href: string) => {
    const route = href.split("?")[0];
    return navigation.some(item => item.href !== "/nz-console" && (route === item.href || route.startsWith(item.href + "/")));
  };
  const metrics = (["orders", "amount", "models", "stock"] as const)
    .flatMap(kind => dashboard.metrics.filter(metric => metric.kind === kind && permitted(metricDetails[kind].href)));
  const recent = dashboard.recentActions.filter(action => permitted(action.href));
  const quickLinks = shortcuts.flatMap(href => navigation.filter(item => item.href === href));
  const canCreateOrder = permitted("/nz-console/orders");

  return (
    <main className="admin-overview">
      <section className="admin-overview-intro">
        <div><time>{new Intl.DateTimeFormat("ru-RU", { dateStyle: "long", timeZone: adminTimeZone }).format(new Date())}</time><h1>Обзор магазина</h1><p>Показатели и последние события Satin.</p></div>
        <div className="admin-heading-actions">
          <Link className="admin-secondary-button" href="/" target="_blank" rel="noopener noreferrer"><StoreIcon name="external" />Витрина</Link>
          {canCreateOrder && <Link className="admin-primary-button" href="/nz-console/orders/new"><StoreIcon name="plus" />Создать заказ</Link>}
        </div>
      </section>

      {metrics.length > 0 && (
        <section className="admin-overview-metrics" aria-label="Показатели магазина">
          {metrics.map(metric => {
            const info = metricDetails[metric.kind];
            return (
              <Link className="admin-overview-metric" key={metric.kind} href={info.href}>
                <span className="admin-overview-metric-top"><span className="admin-overview-icon"><StoreIcon name={info.icon} /></span><StoreIcon name="chevron" /></span>
                <span>{metric.label}</span><strong>{metric.value}</strong><small>{info.caption}</small>
              </Link>
            );
          })}
        </section>
      )}

      <div className="admin-overview-columns">
        <section className="admin-panel">
          <div className="admin-panel-heading"><h2>Быстрые действия</h2></div>
          <div className="admin-overview-links">
            {quickLinks.map(item => (
              <Link key={item.href} href={item.href}>
                <span className="admin-overview-icon"><StoreIcon name={item.icon} /></span>
                <span><strong>{item.title}</strong><small>{item.summary}</small></span><StoreIcon name="chevron" />
              </Link>
            ))}
          </div>
        </section>
        <section className="admin-panel">
          <div className="admin-panel-heading"><h2>Последние события</h2></div>
          <div className="admin-overview-timeline">
            {recent.map((action, index) => (
              <Link key={action.href + index} href={action.href}>
                <span><strong>{action.title}</strong><small>{action.text}</small></span><time dateTime={action.createdAt.toISOString()}>{action.time}</time>
              </Link>
            ))}
            {!recent.length && <p className="admin-empty">Здесь появятся события из доступных вам разделов.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
