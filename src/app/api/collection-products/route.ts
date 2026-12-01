import { NextResponse } from "next/server";
import { getPublicCatalogData } from "@/lib/public-catalog-db";
import { collectionProducts } from "@/lib/collection-products";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const catalog=await getPublicCatalogData();
    const products=collectionProducts(catalog.productCards,catalog.positions).map(({slug,name,brand,price,colors,image,images,imageTones,isNew,isPopular})=>({slug,name,brand,price,colors,image,images,imageTones,isNew,isPopular}));
    return NextResponse.json({products},{headers:{"Cache-Control":"no-store"}});
  } catch {
    return NextResponse.json({error:"Не удалось загрузить каталог."},{status:503});
  }
}
