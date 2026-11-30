import { NextResponse } from "next/server";

import { getPublicCategoriesFromDb, getPublicNavigationCategories } from "@/lib/public-categories-db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const navigationOnly = new URL(request.url).searchParams.get("navigation") === "1";
  const categories = await (navigationOnly ? getPublicNavigationCategories() : getPublicCategoriesFromDb());

  return NextResponse.json({ categories });
}
