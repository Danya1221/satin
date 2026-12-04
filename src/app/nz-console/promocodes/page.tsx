import { AdminHeading } from "@/components/admin/admin-heading";
import { PromocodesAdminClient } from "@/components/admin/promocodes-admin-client";

export const dynamic = "force-dynamic";

export default function PromocodesPage() {
  return (
    <main>
      <AdminHeading title="Промокоды" description="Задавайте размер скидки, срок действия и условия применения промокодов." />
      <PromocodesAdminClient />
    </main>
  );
}
