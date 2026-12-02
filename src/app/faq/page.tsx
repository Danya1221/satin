import { getPageBlocks } from "@/lib/page-builder-db";
import { getPublicFaq } from "@/lib/public-faq-db";
import { FaqClient } from "./faq-client";
import "./faq-studio.css";

export const dynamic = "force-dynamic";

export default async function FaqPage() {
  const [faq, pageBlocks] = await Promise.allSettled([
    getPublicFaq(),
    getPageBlocks("faq"),
  ]);

  return (
    <FaqClient
      initialFaq={faq.status === "fulfilled" ? {
        categories: faq.value.categories,
        highlights: faq.value.highlights,
      } : undefined}
      initialPage={pageBlocks.status === "fulfilled" ? { pageBlocks: pageBlocks.value } : undefined}
    />
  );
}
