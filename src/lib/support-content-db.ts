import "server-only";

import { prisma } from "@/lib/db";
import { getEditableSupportTopics } from "@/lib/support-topics-db";

export async function getSupportContent() {
  const [features, questions, topics] = await Promise.all([
    prisma.supportFeature.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, title: true, text: true, icon: true, image: true, isActive: true, sortOrder: true },
    }),
    prisma.supportFaqItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, question: true, answer: true, isActive: true, sortOrder: true },
    }),
    getEditableSupportTopics(),
  ]);

  return { features, questions, topics };
}

export type SupportContent = Awaited<ReturnType<typeof getSupportContent>>;
