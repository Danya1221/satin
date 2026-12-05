import Link from "next/link";
import { AdminHeading } from "@/components/admin/admin-heading";

import { OrderEditorForm } from "@/components/admin/order-editor-form";
import { getAuthSession } from "@/lib/auth";
import { getOrderEditorOptions } from "@/lib/admin-orders-db";
import { prisma } from "@/lib/db";
import { getOrderFunnel } from "@/lib/order-funnels-db";
import { workflowForFunnel } from "@/lib/order-funnels";
import { getOrderWorkflowSettings } from "@/lib/order-workflow-db";

export const dynamic = "force-dynamic";

export default async function NewAdminOrderPage({ searchParams }: { searchParams: Promise<{ funnel?: string }> }) {
  const { funnel: funnelId } = await searchParams;
  const [options, session, workflow, funnel] = await Promise.all([
    getOrderEditorOptions(),
    getAuthSession(),
    getOrderWorkflowSettings(),
    typeof funnelId === "string" && funnelId ? getOrderFunnel(funnelId) : null,
  ]);
  const currentAdmin = session?.login
    ? await prisma.adminUser.findUnique({ where: { login: session.login }, select: { id: true, name: true, login: true } })
    : null;

  return (
    <main className="admin-order-edit">
      <AdminHeading title={"Создать заказ"} description={funnel ? `Воронка «${funnel.name}». Проверьте клиента, способ получения и товары.` : "Проверьте клиента, способ получения и состав заказа."}
        actions={<Link className="admin-secondary-button" href={funnel ? `/nz-console/orders?view=board&funnel=${funnel.id}` : "/nz-console/orders"}>Назад</Link>} />
          <OrderEditorForm
            mode="create"
            customers={options.customers}
            positions={options.positions}
            staff={options.staff}
            workflow={funnel ? workflowForFunnel(funnel) : workflow}
            funnelId={funnel?.id}
            defaultAssigneeId={currentAdmin?.id || ""}
            defaultAssigneeName={currentAdmin?.name || currentAdmin?.login || session?.name || session?.login || ""}
          />
    </main>
  );
}
