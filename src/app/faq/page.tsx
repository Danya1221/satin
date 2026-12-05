import { standardPageMetadata } from "@/lib/store-seo";
import { getPageBlocks } from "@/lib/page-builder-db";
import { getPublicFaq } from "@/lib/public-faq-db";
import { getLegalSettings } from "@/lib/legal-db";
import { FaqClient } from "./faq-client";
import "./faq-studio.css";

export const dynamic = "force-dynamic";

export function generateMetadata() { return standardPageMetadata("/faq"); }

export default async function FaqPage() {
  const [faq, pageBlocks, legal] = await Promise.allSettled([
    getPublicFaq(),
    getPageBlocks("faq"),
    getLegalSettings(),
  ]);

  return (
    <FaqClient
      initialFaq={faq.status === "fulfilled" ? {
        categories: faq.value.categories,
        highlights: faq.value.highlights,
      } : undefined}
      initialPage={pageBlocks.status === "fulfilled" ? { pageBlocks: pageBlocks.value } : undefined}
      guideSettings={legal.status === "fulfilled" ? {
        deliveryTerms: legal.value.deliveryTerms,
        paymentTerms: legal.value.paymentTerms,
        warrantyTerms: legal.value.warrantyTerms,
        returnAddress: legal.value.returnAddress,
        email: legal.value.email,
      } : undefined}
    />
  );
}
