import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeading } from "@/components/admin/admin-heading";
import { OrderFunnelsForm } from "@/components/admin/order-funnels-form";
import { OrderWorkflowSettingsForm } from "@/components/admin/order-workflow-settings-form";
import { canAccessAdminSection } from "@/lib/admin-access";
import { getAuthSession } from "@/lib/auth";
import { getOrderFunnels } from "@/lib/order-funnels-db";
import { getOrderWorkflowSettings } from "@/lib/order-workflow-db";
import "../order-funnels.css";

export const dynamic = "force-dynamic";

export default async function OrderSettingsPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  if (!canAccessAdminSection(await getAuthSession(), "order-settings")) redirect("/nz-console/orders");
  const standard = (await searchParams).section === "standard";

  return (
    <main>
      <AdminHeading title="Воронки и этапы" description="Создавайте отдельные доски заказов со своими этапами. Основная воронка использует этапы курьера и самовывоза."
        actions={<Link href="/nz-console/orders?view=board" className="admin-secondary-button">К доске заказов</Link>} />
      <nav className="admin-editor-tabs" aria-label="Настройки воронок">
        <Link href="/nz-console/orders/settings" className="admin-secondary-button" aria-current={!standard ? "page" : undefined}>Отдельные воронки</Link>
        <Link href="/nz-console/orders/settings?section=standard" className="admin-secondary-button" aria-current={standard ? "page" : undefined}>Основная воронка</Link>
      </nav>
      {standard ? <OrderWorkflowSettingsForm initialSettings={await getOrderWorkflowSettings()} /> : <OrderFunnelsForm initialFunnels={await getOrderFunnels()} />}
    </main>
  );
}
