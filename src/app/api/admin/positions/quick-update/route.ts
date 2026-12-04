import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { canAccessAdminSection } from "@/lib/admin-access";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

const fields = ["price", "stock"] as const;
type Values = Partial<Record<(typeof fields)[number], number>>;
type Change = { id: string; expected: Values; values: Values };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 2_147_483_647;
}

function parseChanges(body: unknown): Change[] | null {
  if (!isRecord(body) || !Array.isArray(body.changes) || body.changes.length < 1 || body.changes.length > 100) return null;

  const result: Change[] = [];
  const ids = new Set<string>();
  for (const row of body.changes) {
    if (!isRecord(row) || typeof row.id !== "string" || !row.id || row.id.length > 200 || ids.has(row.id)) return null;
    if (!isRecord(row.expected) || !isRecord(row.values)) return null;

    const change: Change = { id: row.id, expected: {}, values: {} };
    for (const field of fields) {
      if (!(field in row.values)) continue;
      const value = row.values[field];
      const expected = row.expected[field];
      if (!isNonNegativeInteger(value) || !isNonNegativeInteger(expected)) return null;
      change.values[field] = value;
      change.expected[field] = expected;
    }
    if (Object.keys(change.values).length === 0) return null;
    ids.add(row.id);
    result.push(change);
  }
  return result.sort((a, b) => a.id.localeCompare(b.id));
}

class StalePosition extends Error {}

export async function PATCH(request: Request) {
  if (!canAccessAdminSection(await getAuthSession(), "positions")) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }
  const changes = parseChanges(await request.json().catch(() => null));
  if (!changes) return NextResponse.json({ error: "Введите целые неотрицательные цены и остатки." }, { status: 400 });

  try {
    const positions = await prisma.$transaction(async tx => {
      const items = await tx.productVariant.findMany({
        where: { id: { in: changes.map(change => change.id) } },
        select: { id: true, sku: true, status: true },
      });
      const existing = new Map(items.map(item => [item.id, item]));
      const updated = [];

      for (const change of changes) {
        const row = existing.get(change.id);
        if (!row) throw new StalePosition("Одна из позиций больше не найдена. Обновите список.");
        const stock = change.values.stock;
        const status = stock !== undefined && (row.status === "active" || row.status === "out_of_stock")
          ? (stock > 0 ? "active" : "out_of_stock")
          : undefined;
        const result = await tx.productVariant.updateMany({
          where: { id: row.id, ...change.expected, ...(stock !== undefined && { status: row.status }) },
          data: { ...change.values, status },
        });
        if (result.count !== 1) throw new StalePosition(`Позиция ${row.sku} уже изменилась. Обновите список перед сохранением.`);
        updated.push({ id: row.id, ...change.values, status: status ?? row.status });
      }
      return updated;
    }, { timeout: 15_000 });
    return NextResponse.json({ ok: true, positions });
  } catch (error) {
    if (error instanceof StalePosition || (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")) {
      return NextResponse.json({ error: error instanceof StalePosition ? error.message : "Список изменился. Обновите его перед сохранением." }, { status: 409 });
    }
    return NextResponse.json({ error: "Не удалось сохранить цены и остатки." }, { status: 500 });
  }
}
