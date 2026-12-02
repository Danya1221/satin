import { NextRequest, NextResponse } from "next/server";
import { getPublicCollectionProducts } from "@/lib/public-catalog-db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const slugs = [...new Set(request.nextUrl.searchParams.getAll("slug").filter(Boolean))].slice(0, 40);
  try {
    const cards = await getPublicCollectionProducts({ slugs });
    const products = cards.map(({ slug, name, brand, price, colors, images, imageTones, isNew, isPopular }) =>
      ({ slug, name, brand, price, colors, images, imageTones, isNew, isPopular })
    );
    return NextResponse.json({ products }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Не удалось загрузить сохранённые товары." }, { status: 503 });
  }
}
