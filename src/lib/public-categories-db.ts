import "server-only";

import { categoryPath, decodeRouteSegment } from "@/lib/route-paths";

import { prisma } from "@/lib/db";

export type PublicCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  href: string;
  seoTitle: string;
  seoDescription: string;
};

/** Small navigation payload; category photos are deliberately not selected. */
export async function getPublicNavigationCategories() {
  const categories = await prisma.category.findMany({
    where: { status: "active" },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { slug: true, name: true },
  });
  return categories.map(category => ({ id: category.slug, slug: category.slug, name: category.name, href: categoryPath(category.slug) }));
}

export async function getPublicCategoriesFromDb(): Promise<PublicCategory[]> {
  const categories = await prisma.category.findMany({
    where: {
      status: "active",
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return categories.map((category) => ({
    id: category.slug,
    slug: category.slug,
    name: category.name,
    description: category.description,
    image: category.image ?? "",
    href: categoryPath(category.slug),
    seoTitle: category.seoTitle,
    seoDescription: category.seoDescription,
  }));
}

export async function getPublicCategoryBySlug(slug: string): Promise<PublicCategory | null> {
  const category = await prisma.category.findFirst({
    where: {
      slug: decodeRouteSegment(slug),
      status: "active",
    },
  });

  if (!category) {
    return null;
  }

  return {
    id: category.slug,
    slug: category.slug,
    name: category.name,
    description: category.description,
    image: category.image ?? "",
    href: categoryPath(category.slug),
    seoTitle: category.seoTitle,
    seoDescription: category.seoDescription,
  };
}

export async function getPublicCategorySlugs() {
  const categories = await prisma.category.findMany({
    where: { status: "active" },
    select: { slug: true },
  });

  return categories.map((category) => category.slug);
}
