import { permanentRedirect } from "next/navigation";
import { seoQueryString } from "@/lib/store-seo";

export default async function CheckoutPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = seoQueryString(await searchParams);
  permanentRedirect(`/cart${query.size ? `?${query}` : ""}`);
}
