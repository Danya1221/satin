import Link from "next/link";
import { AdminHeading } from "@/components/admin/admin-heading";
import { notFound } from "next/navigation";

import { OrderEditorForm } from "@/components/admin/order-editor-form";
import { getAdminOrder, getOrderEditorOptions } from "@/lib/admin-orders-db";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getOrderFunnel } from "@/lib/order-funnels-db";
import { workflowForFunnel } from "@/lib/order-funnels";
import { getOrderWorkflowSettings } from "@/lib/order-workflow-db";

export const dynamic = "force-dynamic";

export default async function EditAdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [order, options, workflow, session] = await Promise.all([
    getAdminOrder(id),
    getOrderEditorOptions(),
    getOrderWorkflowSettings(),
    getAuthSession(),
  ]);

  if (!order) notFound();
  const funnel = order.funnelStage ? await getOrderFunnel(order.funnelStage.funnelId) : null;

  const currentAdmin = session?.login
    ? await prisma.adminUser.findUnique({
        where: { login: session.login },
        select: { id: true, name: true, login: true },
      })
    : null;

  return (
    <main className="admin-order-edit">
      <AdminHeading title={`Редактировать заказ ${order.publicId}`} description="Проверьте клиента, способ получения и состав заказа."
        actions={<Link className="admin-secondary-button" href={`/nz-console/orders/${encodeURIComponent(order.publicId)}`}>Назад</Link>} />
          <OrderEditorForm
            mode="edit"
            customers={options.customers}
            positions={options.positions}
            staff={options.staff}
            workflow={funnel ? workflowForFunnel(funnel) : workflow}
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
              status: order.funnelStageId ?? order.status,
              funnelStageId: order.funnelStageId,
              comment: order.comment,
              managerComment: order.managerComment,
              assignedToId: order.assignedToId || "",
              items: order.items.map((item) => ({
                variantId: item.variantId || "",
                quantity: item.quantity,
                price: item.price,
              })),
            }}
            defaultAssigneeId={currentAdmin?.id || ""}
            defaultAssigneeName={
              currentAdmin?.name || currentAdmin?.login || session?.name || session?.login || ""
            }
          />
    </main>
  );
}
