import { NextResponse } from "next/server";
import { getPublicFaq } from "@/lib/public-faq-db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getPublicFaq());
  } catch (error) {
    console.error("FAQ public load failed", error);
    return NextResponse.json({ categories: [], highlights: [] }, { status: 500 });
  }
}
