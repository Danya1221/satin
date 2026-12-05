"use client";
import { productPath } from "@/lib/route-paths";
import Link from "next/link";
import { ProductCardPhoto } from "@/components/product-card-photo";
import { productImageCandidates } from "@/lib/product-image-candidates";
import { StoreIcon } from "@/components/store-icon";
import { StudioCatalogCard, catalogResultLabel } from "@/components/catalog-studio";
import type { StoreProduct } from "@/components/store-product-card";

export type CollectionArrival=StoreProduct&{shortDescription?:string;categoryName?:string;promoImage?:string};

export function CollectionHeader({title,count,subtitle}:{title:string;count?:number;subtitle?:string}) {
  return <header className="studio-collection-header">
    <nav className="studio-collection-breadcrumb" aria-label="Хлебные крошки"><Link href="/">Главная</Link><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav>
    <div className="studio-collection-title-row">
      <div className="studio-collection-title"><h1>{title}</h1>{typeof count==="number"&&<span>{catalogResultLabel(count)}</span>}</div>
      <Link className="studio-collection-catalog" href="/catalog">В каталог <StoreIcon name="arrow"/></Link>
    </div>
    {subtitle&&<p>{subtitle}</p>}
  </header>;
}

export function CollectionEmpty({kind}:{kind:"favorites"|"new"}) {
  const saved=kind==="favorites";
  return <div className="studio-collection-empty store-info-card mt-8">
    <span className="studio-collection-empty-icon"><StoreIcon name={saved?"heart":"sparkles"}/></span>
    <div><h2>{saved?"Сохраните то, что нравится":"Новинок пока нет"}</h2><p>{saved?"Нажмите на сердечко в каталоге, чтобы вернуться к выбранной технике.":"Посмотрите остальные модели в каталоге."}</p></div>
    <Link className="store-button" href="/catalog">Открыть каталог <StoreIcon name="arrow"/></Link>
  </div>;
}

export function FeaturedArrival({product,favorite,onToggleFavorite}:{product:CollectionArrival;favorite:boolean;onToggleFavorite:()=>void}) {
  return <article className="studio-new-feature">
    <Link className="studio-new-feature-link" href={productPath(product.slug)} data-soft-nav="true">
      <div className="studio-new-feature-copy">
        <span className="studio-new-feature-tag"><StoreIcon name="sparkles"/>Новинка</span>
        <div className="studio-new-feature-category">{[product.brand,product.categoryName].filter(Boolean).join(" / ")}</div>
        <h2>{product.name}</h2>
        {product.shortDescription&&<p>{product.shortDescription}</p>}
        <div className="studio-new-feature-price">{product.price||"Цена по запросу"}</div>
        <span className="studio-new-feature-action">Смотреть модель <StoreIcon name="arrow"/></span>
      </div>
      <ProductCardPhoto images={productImageCandidates({image:product.promoImage||product.image,images:productImageCandidates(product)})} imageTones={product.imageTones} name={product.name} priority/>
    </Link>
    <button className="studio-catalog-favorite" type="button" aria-label={favorite?`Убрать ${product.name} из избранного`:`Добавить ${product.name} в избранное`} aria-pressed={favorite} onClick={onToggleFavorite}><StoreIcon name="heart"/></button>
  </article>;
}

export function ArrivalShowcase({arrivals,favoriteSlugs,onToggleFavorite}:{arrivals:CollectionArrival[];favoriteSlugs:string[];onToggleFavorite:(slug:string,product:CollectionArrival)=>void}) {
  const [featured,...rest]=arrivals;
  if(!featured)return <CollectionEmpty kind="new"/>;
  return <section className="studio-new-showcase" aria-label="Новые поступления">
    <FeaturedArrival product={featured} favorite={favoriteSlugs.includes(featured.slug)} onToggleFavorite={()=>onToggleFavorite(featured.slug,featured)}/>
    {rest.length>0&&<><div className="studio-new-grid-heading"><h2>Ещё новинки</h2><span>{catalogResultLabel(rest.length)}</span></div><div className="store-catalog-grid studio-collection-grid">{rest.map(product=><StudioCatalogCard key={product.slug} product={product} favorite={favoriteSlugs.includes(product.slug)} onToggleFavorite={()=>onToggleFavorite(product.slug,product)}/>)}</div></>}
  </section>;
}
