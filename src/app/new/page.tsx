import { standardPageMetadata } from "@/lib/store-seo";
import { getPublicNewPage } from "@/lib/public-new-page";
import { NewArrivalsClient } from "./new-arrivals-client";

export const dynamic = "force-dynamic";

export function generateMetadata() { return standardPageMetadata("/new"); }

export default async function NewPage() {
  const initialData = await getPublicNewPage().catch(() => undefined);
  return <NewArrivalsClient initialData={initialData} />;
}
