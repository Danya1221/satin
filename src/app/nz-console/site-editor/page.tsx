import { productPath } from "@/lib/route-paths";
import { SiteEditorForm } from "@/components/admin/site-editor-form";
import { prisma } from "@/lib/db";
import { getPageBuilderState } from "@/lib/page-builder-db";
import { getSiteEditorSettings } from "@/lib/site-settings-db";
import { getSiteContentLibrary } from "@/lib/site-content-library-db";

export const dynamic = "force-dynamic";

export default async function AdminSiteEditorPage() {
  const [settings, pageBuilder, contentLibrary, product] = await Promise.all([
    getSiteEditorSettings(),
    getPageBuilderState(),
    getSiteContentLibrary(),
    prisma.product.findFirst({
      where: { status: "active", variants: { some: { status: { in: ["active", "out_of_stock"] } } } },
      select: { slug: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  return (
    <SiteEditorForm
      initialSettings={settings}
      initialPageBuilder={pageBuilder}
      initialContentLibrary={contentLibrary}
      productHref={product ? productPath(product.slug) : "/catalog"}
    />
  );
}
