import { BackLink } from "@/components/back-link";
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
    <main className="min-h-screen bg-[#020814] px-4 py-4 text-white sm:px-6 sm:py-6">
      <div className="mx-auto max-w-[1600px]">
        <header className="flex min-h-[76px] items-center justify-between rounded-2xl border border-white/10 bg-white/[0.035] px-4 sm:px-6">
          <Link href="/nz-console" className="text-xl font-bold tracking-[-0.04em]">
            Quantumm Console
          </Link>

          <div className="hidden items-center gap-3 text-sm text-white/55 md:flex">
            <span>Позиции / SKU</span>
            <span>·</span>
            <span>цены и наличие из БД</span>
          </div>

          <Link
            href="/"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-medium transition-colors hover:border-blue-500/40 hover:bg-blue-500/10"
          >
            На сайт
          </Link>
        </header>

        <section className="mt-10">
          <BackLink href="/nz-console" label="В админку" variant="admin" />

          <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-4xl font-bold tracking-[-0.055em] sm:text-5xl">
                Позиции / SKU
              </h1>

              <p className="mt-3 max-w-[760px] text-sm leading-relaxed text-white/55">
                Найдите позицию по модели, комплектации или артикулу и введите цену и остаток прямо в списке.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a href="#positions-import" className="rounded-xl border border-blue-500/35 bg-blue-500/10 px-7 py-4 text-sm font-medium text-blue-400 transition-colors hover:bg-blue-500/15">
                Импорт XLSX
              </a>

              <Link
                href="/nz-console/positions/new"
                className="rounded-xl bg-blue-600 px-7 py-4 text-sm font-medium text-white transition-colors hover:bg-blue-500"
              >
                Добавить позицию
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <div className="flex flex-wrap gap-2 border-b border-white/10">
            {tabs.map((tab) => {
              const active = activeTab === tab.value || (!activeTab && tab.value === "all");
              return (
                <Link
                  key={tab.value}
                  href={buildHref(currentParams, { tab: tab.value === "all" ? undefined : tab.value })}
                  prefetch={false}
                  className={`relative px-4 py-4 text-sm font-medium transition-colors ${
                    active ? "text-white" : "text-white/45 hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>

                  <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${active ? "bg-blue-600 text-white" : "bg-white/10 text-white/45"}`}>
                    {tab.count}
                  </span>

                  {active && <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-blue-500" />}
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mt-6 rounded-[28px] border border-white/10 bg-white/[0.035] p-5">
          <Form action="/nz-console/positions" prefetch={false} key={buildHref(currentParams, {})} className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <input type="hidden" name="tab" value={activeTab === "all" ? "" : activeTab} />
            <div className="grid flex-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_220px_180px_160px_160px]">
              <input
                name="q"
                defaultValue={currentParams.q}
                placeholder="Поиск по названию / модели / SKU"
                className="h-12 flex-1 rounded-xl border border-white/10 bg-black/20 px-5 text-sm text-white outline-none placeholder:text-white/35 focus:border-blue-500/50"
              />

              <select name="productId" defaultValue={currentParams.productId} className="h-12 rounded-xl border border-white/10 bg-[#060c16] px-5 text-sm font-medium text-white outline-none transition-colors hover:border-blue-500/40 focus:border-blue-500/50">
                <option value="">Все модели</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} · {product.brand}
                  </option>
                ))}
              </select>

              <select name="brand" defaultValue={currentParams.brand} className="h-12 rounded-xl border border-white/10 bg-[#060c16] px-5 text-sm font-medium text-white outline-none transition-colors hover:border-blue-500/40 focus:border-blue-500/50">
                <option value="">Все бренды</option>
                {brandOptions.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>

              <select name="stock" defaultValue={currentParams.stock} className="h-12 rounded-xl border border-white/10 bg-[#060c16] px-5 text-sm font-medium text-white outline-none transition-colors hover:border-blue-500/40 focus:border-blue-500/50">
                <option value="">Любое наличие</option>
                <option value="in">В наличии</option>
                <option value="out">Нет в наличии</option>
              </select>

              <select name="status" defaultValue={currentParams.status} className="h-12 rounded-xl border border-white/10 bg-[#060c16] px-5 text-sm font-medium text-white outline-none transition-colors hover:border-blue-500/40 focus:border-blue-500/50">
                <option value="">Любой статус</option>
                <option value="active">Активна</option>
                <option value="draft">Черновик</option>
                <option value="hidden">Скрыта</option>
                <option value="out_of_stock">Нет в наличии</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/nz-console/positions" className="rounded-xl border border-white/10 bg-white/[0.03] px-6 py-3 text-center text-sm font-medium text-white transition-colors hover:border-blue-500/40 hover:bg-blue-500/10">
                Сбросить
              </Link>
              <button type="submit" className="rounded-xl bg-blue-600 px-6 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-blue-500">
                Применить
              </button>
            </div>
          </Form>
        </section>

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
