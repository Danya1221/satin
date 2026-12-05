import { siteUrl } from "@/lib/store-seo";

export function JsonLd({ value }: { value: Record<string, unknown> }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...value }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function BreadcrumbData({ items }: { items: { name: string; path: string }[] }) {
  return <JsonLd value={{
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, path }, index) => ({
      "@type": "ListItem", position: index + 1, name, item: siteUrl(path),
    })),
  }} />;
}
