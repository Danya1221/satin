import { standardPageMetadata } from "@/lib/store-seo";

export function generateMetadata() {
  return standardPageMetadata("/help");
}

export default function HelpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
