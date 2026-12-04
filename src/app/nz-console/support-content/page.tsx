import { SupportContentAdminClient } from "@/components/admin/support-content-admin-client";
import { getSupportContent } from "@/lib/support-content-db";

export const dynamic = "force-dynamic";

export default async function SupportContentPage() {
  const content = await getSupportContent().catch(() => null);
  return <SupportContentAdminClient initialContent={content} />;
}
