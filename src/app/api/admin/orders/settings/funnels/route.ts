import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { canAccessAdminSection } from "@/lib/admin-access";
import { getAuthSession } from "@/lib/auth";
import { FunnelConflict, saveOrderFunnel } from "@/lib/order-funnels-db";

export async function POST(request: Request) {
  if (!canAccessAdminSection(await getAuthSession(), "order-settings")) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }

  try {
    const funnel = await saveOrderFunnel(await request.json());
    return NextResponse.json({ funnel });
  } catch (error) {
    if (error instanceof FunnelConflict || (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025")) {
      return NextResponse.json({ error: "Воронка изменилась. Обновите страницу и повторите." }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return NextResponse.json({ error: "Не удалось сохранить воронку. Повторите попытку." }, { status: 500 });
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : "Не удалось сохранить воронку." }, { status: 400 });
  }
}
