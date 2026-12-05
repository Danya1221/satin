import { standardPageMetadata } from "@/lib/store-seo";
import { InformationPage } from "@/components/information-page";
export const dynamic = "force-dynamic";
export function generateMetadata() { return standardPageMetadata("/cookies"); }
export default function Page() { return <InformationPage kind="cookies" />; }
