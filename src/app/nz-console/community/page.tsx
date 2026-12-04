import { AdminHeading } from "@/components/admin/admin-heading";
import { CommunityAdminClient } from "@/components/admin/community-admin-client";

export const dynamic = "force-dynamic";

export default function CommunityPage() {
  return (
    <main>
      <AdminHeading title="Отзывы и вопросы о товарах" description="Читайте отзывы, отвечайте на вопросы и решайте, какие сообщения показывать в карточках товаров." />
      <CommunityAdminClient />
    </main>
  );
}
