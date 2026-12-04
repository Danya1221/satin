import Link from "next/link";
import { AdminHeading } from "@/components/admin/admin-heading";
import { FaqAdminClient } from "@/components/admin/faq-admin-client";
import { StoreIcon } from "@/components/store-icon";

export const dynamic = "force-dynamic";

export default function AdminFaqPage() {
  return (
    <main>
      <AdminHeading title="Частые вопросы" description="Добавляйте справочные статьи для покупателей, объединяйте их по темам и меняйте порядок."
        actions={<Link href="/faq" target="_blank" rel="noopener noreferrer" className="admin-secondary-button"><StoreIcon name="external" />Открыть справку</Link>} />
      <FaqAdminClient />
    </main>
  );
}
