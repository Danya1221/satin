import { categoryPath } from "@/lib/route-paths";
import Link from "next/link";
import Form from "next/form";
import { StoreIcon } from "@/components/store-icon";
import { AdminHeading } from "@/components/admin/admin-heading";
import { CategoryStatusToggle } from "@/components/admin/category-status-toggle";
import { SortOrderInput } from "@/components/admin/sort-order-input";
import {
  getAdminCategoriesDetailed,
  getAdminCategoryStatusClass,
  getAdminCategoryStatusLabel,
} from "@/lib/admin-categories-db";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const status = typeof params.status === "string" ? params.status : "";
  const allCategories = await getAdminCategoriesDetailed();
  const categories = allCategories.filter(category =>
    (!query || `${category.name} ${category.slug}`.toLocaleLowerCase("ru").includes(query.toLocaleLowerCase("ru"))) &&
    (!status || category.status === status)
  );

  return (
    <main className="admin-record-workspace">
      <AdminHeading title="Категории" description="Управляйте разделами каталога, фотографиями и порядком на витрине."
        actions={<Link href="/nz-console/categories/new" className="admin-primary-button"><StoreIcon name="plus" />Добавить категорию</Link>} />
      <Form className="admin-filter-surface" action="/nz-console/categories" key={`${query}/${status}`}>
        <label><span>Поиск</span><input type="search" name="q" defaultValue={query} placeholder="Название или адрес категории" /></label>
        <label><span>Статус</span><select name="status" defaultValue={status}><option value="">Все статусы</option><option value="active">Активные</option><option value="hidden">Скрытые</option><option value="draft">Черновики</option></select></label>
        <button className="admin-primary-button" type="submit">Найти</button>
        {(query || status) && <Link className="admin-secondary-button" href="/nz-console/categories">Сбросить</Link>}
      </Form>
      <p className="admin-list-count">Показано {categories.length} из {allCategories.length}</p>
      <section className="admin-record-list admin-category-records" aria-label="Список категорий">
        <div className="admin-record-head" aria-hidden="true"><span>Категория</span><span>Товары</span><span>Статус</span><span>Порядок</span><span>Действия</span></div>
        {categories.map(category => (
          <article className="admin-record-row" key={category.id}>
            <div className="admin-record-name">
              <Link href={`/nz-console/categories/${category.id}`}>{category.name}</Link>
              <small>/catalog/{category.slug}</small>
              {category.description && <small className="line-clamp-2">{category.description}</small>}
            </div>
            <div><span className="admin-narrow-label">Товары</span><strong>{category.productsCount}</strong></div>
            <div><span className="admin-narrow-label">Статус</span><span className={`admin-status-pill ${getAdminCategoryStatusClass(category.status)}`}>{getAdminCategoryStatusLabel(category.status)}</span></div>
            <div><span className="admin-narrow-label">Порядок</span><SortOrderInput id={category.id} value={category.sortOrder} apiPath="/api/admin/categories" extraBody={{ name: category.name, slug: category.slug }} /></div>
            <div className="admin-record-actions">
              <Link href={`/nz-console/categories/${category.id}`} className="admin-secondary-button">Изменить</Link>
              <Link href={categoryPath(category.slug)} className="admin-secondary-button" target="_blank" rel="noopener noreferrer">На витрине</Link>
              <CategoryStatusToggle id={category.id} status={category.status} />
            </div>
          </article>
        ))}
        {!categories.length && <p className="admin-empty">Категории не найдены. Проверьте фильтры или добавьте категорию.</p>}
      </section>
    </main>
  );
}
