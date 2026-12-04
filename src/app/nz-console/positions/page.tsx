import { AdminHeading } from "@/components/admin/admin-heading";
import { StoreIcon } from "@/components/store-icon";
import Link from "next/link";
import Form from "next/form";

import { PositionsQuickEditor } from "@/components/admin/positions-quick-editor";
import "./quick-positions.css";
import { PositionsImportForm } from "@/components/admin/positions-import-form";
import { getAdminPositionPage, type AdminPositionFilters } from "@/lib/admin-positions-db";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function buildHref(params: AdminPositionFilters, patch: AdminPositionFilters) {
  const merged = new URLSearchParams();
  const next = { ...params, ...patch };

  for (const [key, value] of Object.entries(next)) {
    if (value) {
      merged.set(key, value);
    }
  }

  const query = merged.toString();

  return query ? `/nz-console/positions?${query}` : "/nz-console/positions";
}

export default async function AdminPositionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const read = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const rawTab = read("tab");
  const activeTab = ["active", "out", "draft", "hidden"].includes(rawTab) ? rawTab : "all";
  const currentParams = {
    tab: activeTab === "all" ? undefined : activeTab,
    q: read("q"),
    productId: read("productId"),
    brand: read("brand"),
    stock: read("stock"),
    status: read("status"),
  };
  const { counts, positions, products, page, pageCount, offset } = await getAdminPositionPage({ ...currentParams, page: read("page") });
  const brandOptions = [...new Set(products.map(product => product.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru"));
  const tabs = [
    { label: "Все", value: "all", count: counts.all },
    { label: "В продаже", value: "active", count: counts.active },
    { label: "Нет в наличии", value: "out", count: counts.out },
    { label: "Черновики", value: "draft", count: counts.draft },
    { label: "Скрытые", value: "hidden", count: counts.hidden },
  ];

  return (
    <main className="admin-record-workspace">
      <div>
        <AdminHeading title="Цены и остатки" description="Находите комплектации по модели или артикулу. Цену и количество можно изменить в нескольких строках и сохранить разом."
          actions={<><a href="#positions-import" className="admin-secondary-button">Импорт из Excel</a><Link href="/nz-console/positions/new" className="admin-primary-button"><StoreIcon name="plus" />Добавить позицию</Link></>} />

        <nav className="admin-editor-tabs" aria-label="Статус позиции">
          {tabs.map(tab => (
            <Link key={tab.value} href={buildHref(currentParams, { tab: tab.value === "all" ? undefined : tab.value })}
              aria-current={activeTab === tab.value ? "page" : undefined} prefetch={false} className="admin-secondary-button">
              {tab.label}<span className="admin-count">{tab.count}</span>
            </Link>
          ))}
        </nav>

        <Form action="/nz-console/positions" prefetch={false} key={buildHref(currentParams, {})} className="admin-filter-surface">
          <input type="hidden" name="tab" value={activeTab === "all" ? "" : activeTab} />
          <label><span>Поиск позиции</span><input type="search" name="q" defaultValue={currentParams.q} placeholder="Модель, цвет или артикул" /></label>
          <label><span>Модель</span><select name="productId" defaultValue={currentParams.productId}>
            <option value="">Все модели</option>
            {products.map(product => <option key={product.id} value={product.id}>{product.name} · {product.brand}</option>)}
          </select></label>
          <label><span>Бренд</span><select name="brand" defaultValue={currentParams.brand}>
            <option value="">Все бренды</option>
            {brandOptions.map(brand => <option key={brand}>{brand}</option>)}
          </select></label>
          <label><span>Наличие</span><select name="stock" defaultValue={currentParams.stock}>
            <option value="">Любое наличие</option><option value="in">В наличии</option><option value="out">Нет в наличии</option>
          </select></label>
          <label><span>Видимость</span><select name="status" defaultValue={currentParams.status}>
            <option value="">Любой статус</option><option value="active">Активна</option><option value="draft">Черновик</option><option value="hidden">Скрыта</option><option value="out_of_stock">Нет в наличии</option>
          </select></label>
          <button type="submit" className="admin-primary-button">Применить</button>
          {Object.values(currentParams).some(Boolean) && <Link href="/nz-console/positions" className="admin-secondary-button">Сбросить</Link>}
        </Form>

        <PositionsQuickEditor rows={positions} />

        {pageCount > 1 && (
          <nav aria-label="Страницы позиций" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>Показано {offset + 1}–{offset + positions.length} из {counts.filtered}</span>
            <div className="flex items-center gap-3">
              {page > 1 && <Link prefetch={false} className="admin-mini-button" href={buildHref(currentParams, { page: page === 2 ? undefined : String(page - 1) })}>Назад</Link>}
              <span>Страница {page} из {pageCount}</span>
              {page < pageCount && <Link prefetch={false} className="admin-mini-button" href={buildHref(currentParams, { page: String(page + 1) })}>Далее</Link>}
            </div>
          </nav>
        )}

        <section id="positions-import" className="my-8 scroll-mt-6">
          <PositionsImportForm />
        </section>
      </div>
    </main>
  );
}
