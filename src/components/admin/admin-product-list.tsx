"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ProductVisibilityButton } from "@/components/admin/product-visibility-button";
import { SortOrderInput } from "@/components/admin/sort-order-input";

type Status = "active" | "draft" | "hidden" | "out_of_stock";
type Product = {
  id: string; slug: string; name: string; brand: string; categorySlug: string; categoryName: string;
  status: Status; variantsCount: number; minPrice: number | null; stockTotal: number; sortOrder: number;
};
const statuses: Record<Status, string> = { active: "Активен", draft: "Черновик", hidden: "Скрыт", out_of_stock: "Нет в наличии" };
const pageSize = 25;

export function AdminProductList({ products, initialQuery = "", initialBrand = "", initialCategory = "", initialStatus = "" }: {
  products: Product[]; initialQuery?: string; initialBrand?: string; initialCategory?: string; initialStatus?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [brand, setBrand] = useState(initialBrand === "all" ? "" : initialBrand);
  const [category, setCategory] = useState(initialCategory === "all" ? "" : initialCategory);
  const [status, setStatus] = useState(initialStatus === "all" ? "" : initialStatus);
  const [page, setPage] = useState(1);
  const [showOrder, setShowOrder] = useState(false);

  const brands = useMemo(() => [...new Set(products.map(product => product.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru")), [products]);
  const categories = useMemo(() => [...new Map(products.map(product => [product.categorySlug, product.categoryName]))].sort((a, b) => a[1].localeCompare(b[1], "ru")), [products]);
  const filtered = useMemo(() => {
    const words = query.trim().toLocaleLowerCase("ru").split(/\s+/).filter(Boolean);
    return products.filter(product => {
      const index = [product.name, product.brand, product.slug, product.categoryName].join(" ").toLocaleLowerCase("ru");
      return words.every(word => index.includes(word)) && (!brand || product.brand === brand) &&
        (!category || product.categorySlug === category) && (!status || product.status === status);
    });
  }, [products, query, brand, category, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const shown = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function reset() {
    setQuery(""); setBrand(""); setCategory(""); setStatus(""); setPage(1);
  }

  return (
    <>
      <div className="admin-filter-surface" role="group" aria-label="Фильтры товаров">
        <label><span>Поиск товара</span><input type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Модель или бренд" /></label>
        <label><span>Бренд</span><select value={brand} onChange={event => { setBrand(event.target.value); setPage(1); }}><option value="">Все бренды</option>{brands.map(value => <option key={value}>{value}</option>)}</select></label>
        <label><span>Категория</span><select value={category} onChange={event => { setCategory(event.target.value); setPage(1); }}><option value="">Все категории</option>{categories.map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select></label>
        <label><span>Статус</span><select value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}><option value="">Все статусы</option>{Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        {(query || brand || category || status) && <button type="button" className="admin-secondary-button" onClick={reset}>Сбросить</button>}
      </div>
      <div className="admin-record-toolbar"><p className="admin-list-count" role="status">Найдено {filtered.length} из {products.length}</p><button type="button" onClick={() => setShowOrder(value => !value)} aria-pressed={showOrder} className="admin-secondary-button">{showOrder ? "Скрыть порядок" : "Настроить порядок"}</button></div>
      <section className="admin-record-list admin-product-records" aria-label="Список товаров">
        <div className="admin-record-head" aria-hidden="true"><span>Модель</span><span>Варианты</span><span>Цена от</span><span>Остаток</span><span>Статус</span><span>Действия</span></div>
        {shown.map(product => {
          const href = `/nz-console/products/${encodeURIComponent(product.slug)}`;
          return (
            <article key={product.id} className="admin-record-row">
              <div className="admin-record-name">
                <Link prefetch={false} href={href}>{product.name}</Link><small>{product.brand} · {product.categoryName}</small>
                {showOrder && <div className="admin-sort-field"><span>Порядок</span><SortOrderInput id={product.id} value={product.sortOrder} apiPath="/api/admin/products" extraBody={{ action: "set-sort-order" }} /></div>}
              </div>
              <div><span className="admin-narrow-label">Варианты</span><Link className="admin-text-link" prefetch={false} href={`/nz-console/positions?productId=${encodeURIComponent(product.id)}`}>{product.variantsCount} поз.</Link></div>
              <div><span className="admin-narrow-label">Цена от</span>{product.minPrice === null ? "По запросу" : product.minPrice.toLocaleString("ru-RU") + " ₽"}</div>
              <div><span className="admin-narrow-label">Остаток</span>{product.stockTotal} шт.</div>
              <div><span className="admin-narrow-label">Статус</span><span className="admin-status-pill" data-positive={product.status === "active" || undefined}>{statuses[product.status]}</span></div>
              <div className="admin-record-actions"><Link href={href} prefetch={false} className="admin-secondary-button">Изменить</Link><ProductVisibilityButton productId={product.id} currentStatus={product.status} /></div>
            </article>
          );
        })}
        {!shown.length && <p className="admin-empty">Товары не найдены. Измените поиск или сбросьте фильтры.</p>}
      </section>
      {totalPages > 1 && <nav className="admin-record-toolbar" aria-label="Страницы товаров"><span>Страница {currentPage} из {totalPages}</span><div className="admin-heading-actions"><button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className="admin-secondary-button">Назад</button><button type="button" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} className="admin-secondary-button">Далее</button></div></nav>}
    </>
  );
}
