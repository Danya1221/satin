import Link from "next/link";
import { AdminHeading } from "@/components/admin/admin-heading";

import { OrderEditorForm } from "@/components/admin/order-editor-form";
import { getAuthSession } from "@/lib/auth";
import { getOrderEditorOptions } from "@/lib/admin-orders-db";
import { prisma } from "@/lib/db";
import { getOrderWorkflowSettings } from "@/lib/order-workflow-db";

export const dynamic = "force-dynamic";

export default async function NewAdminOrderPage() {
  const [options, session, workflow] = await Promise.all([
    getOrderEditorOptions(),
    getAuthSession(),
    getOrderWorkflowSettings(),
  ]);
  const currentAdmin = session?.login
    ? await prisma.adminUser.findUnique({ where: { login: session.login }, select: { id: true, name: true, login: true } })
    : null;

  return (
    <main className="admin-order-edit">
      <AdminHeading title={"Создать заказ"} description="Проверьте клиента, способ получения и состав заказа."
        actions={<Link className="admin-secondary-button" href={"/nz-console/orders"}>Назад</Link>} />
          <OrderEditorForm
            mode="create"
            customers={options.customers}
            positions={options.positions}
            staff={options.staff}
            workflow={workflow}
            defaultAssigneeId={currentAdmin?.id || ""}
            defaultAssigneeName={currentAdmin?.name || currentAdmin?.login || session?.name || session?.login || ""}
          />
    </main>
  );
}
