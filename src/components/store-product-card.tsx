import Link from "next/link";
import { ProductCardPhoto } from "@/components/product-card-photo";
import { productImageCandidates } from "@/lib/product-image-candidates";
import { StoreIcon } from "@/components/store-icon";
import { productPath } from "@/lib/route-paths";

export type StoreProduct = { slug: string; name: string; price: string; colors?: string[]; brand?: string; image?: string; images?: string[]; imageTones?: Record<string, string>; isNew?: boolean; isPopular?: boolean };
export function productImage(product: StoreProduct) { return productImageCandidates(product)[0] ?? ""; }

export function StoreProductCard({ product, href }: { product: StoreProduct; href?: string }) {
  return <Link href={href ?? productPath(product.slug)} className="store-product-card" draggable={false} data-soft-nav="true">
    <ProductCardPhoto images={productImageCandidates(product)} name={product.name} imageTones={product.imageTones} isNew={product.isNew} />
    <div className="store-product-info">
      {product.brand && <p className="store-product-brand">{product.brand}</p>}
      <h3>{product.name}</h3>
      <div className="store-product-colors" aria-label="Доступные цвета">{Array.from(new Set(product.colors ?? [])).slice(0, 7).map(color => <span key={color} style={{ backgroundColor: color }} />)}</div>
      <div className="store-product-price-row"><span className="store-product-price">{product.price || "Уточнить цену"}</span><span className="store-product-open" aria-hidden="true"><StoreIcon name="arrow" /></span></div>
    </div>
  </Link>;
}
