import "server-only";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export type AdminPositionFilters = {
  tab?: string;
  q?: string;
  productId?: string;
  brand?: string;
  stock?: string;
  status?: string;
  page?: string;
};

export type AdminPositionRow = {
  id: string;
  productId: string;
  sku: string;
  title: string;
  brand: string;
  color: string;
  memory: string;
  sim: string;
  price: number;
  stock: number;
  status: string;
  imageCount: number;
};

type PositionCounts = { all: number; active: number; out: number; draft: number; hidden: number; filtered: number };

const pageSize = 30;
const inSale = Prisma.sql`v."status" = 'active' AND v."stock" > 0`;
const outOfStock = Prisma.sql`(v."stock" <= 0 OR v."status" = 'out_of_stock')`;
const draft = Prisma.sql`v."status" = 'draft'`;
const hidden = Prisma.sql`v."status" = 'hidden'`;
const tabs = new Map([["active", inSale], ["out", outOfStock], ["draft", draft], ["hidden", hidden]]);
const source = Prisma.sql`FROM "ProductVariant" v JOIN "Product" p ON p."id" = v."productId"`;

export async function getAdminPositionPage(filters: AdminPositionFilters) {
  const criteria = [tabs.get(filters.tab ?? "") ?? Prisma.sql`TRUE`];
  if (filters.productId) criteria.push(Prisma.sql`v."productId" = ${filters.productId}`);
  if (filters.brand) criteria.push(Prisma.sql`p."brand" = ${filters.brand}`);
  if (filters.status) criteria.push(Prisma.sql`v."status"::text = ${filters.status}`);
  if (filters.stock === "in") criteria.push(Prisma.sql`v."stock" > 0`);
  if (filters.stock === "out") criteria.push(Prisma.sql`v."stock" <= 0`);
  const search = Prisma.sql`LOWER(CONCAT_WS(' ', v."sku", v."title", v."slug", v."color", v."memory", v."sim", p."name", p."brand"))`;
  const tokens = filters.q?.trim().toLowerCase().split(/\s+/).filter(Boolean).slice(0, 20) ?? [];
  for (const token of tokens) criteria.push(Prisma.sql`STRPOS(${search}, ${token}) > 0`);
  const matches = Prisma.join(criteria, " AND ");

  const [[counts], products] = await Promise.all([
    prisma.$queryRaw<PositionCounts[]>(Prisma.sql`
      SELECT COUNT(*)::int AS "all",
             COUNT(*) FILTER (WHERE ${inSale})::int AS "active",
             COUNT(*) FILTER (WHERE ${outOfStock})::int AS "out",
             COUNT(*) FILTER (WHERE ${draft})::int AS "draft",
             COUNT(*) FILTER (WHERE ${hidden})::int AS "hidden",
             COUNT(*) FILTER (WHERE ${matches})::int AS "filtered"
      ${source}
    `),
    prisma.product.findMany({
      select: { id: true, name: true, brand: true },
      orderBy: [{ sortOrder: "asc" }, { brand: "asc" }, { name: "asc" }],
    }),
  ]);

  const requested = Number(filters.page);
  const pageCount = Math.max(1, Math.ceil(counts.filtered / pageSize));
  const page = Number.isSafeInteger(requested) ? Math.min(pageCount, Math.max(1, requested)) : 1;
  const offset = (page - 1) * pageSize;
  const positions = counts.filtered > 0 ? await prisma.$queryRaw<AdminPositionRow[]>(Prisma.sql`
    SELECT v."id", v."productId", v."sku", v."title", v."color", v."memory", v."sim",
           v."price", v."stock", v."status"::text AS "status", p."brand", CARDINALITY(v."images") AS "imageCount"
    ${source}
    WHERE ${matches}
    ORDER BY p."sortOrder", p."brand", v."createdAt" DESC, v."id"
    LIMIT ${pageSize} OFFSET ${offset}
  `) : [];

  return { counts, positions, products, page, pageCount, offset };
}
