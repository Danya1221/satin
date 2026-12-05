import type { AdminRole } from "@/lib/auth";

export const adminNavigation = [
  { group: "Работа", title: "Обзор", summary: "Сводка и последние события", keywords: "главная dashboard статистика", href: "/nz-console", icon: "home", roles: ["owner", "admin", "manager", "content", "support"] },
  { group: "Работа", title: "Заказы", summary: "Заявки, статусы и доставка", keywords: "закупка заявки доска канбан корзина воронки этапы", href: "/nz-console/orders", icon: "bag", roles: ["owner", "admin", "manager"] },
  { group: "Работа", title: "Обращения", summary: "Диалоги с покупателями", keywords: "чат сообщения тикеты поддержка", href: "/nz-console/support", icon: "help", roles: ["owner", "admin", "manager", "support"] },
  { group: "Каталог", title: "Товары", summary: "Карточки моделей и их описание", keywords: "модели фото карточка продукция", href: "/nz-console/products", icon: "grid", roles: ["owner", "admin", "content"] },
  { group: "Каталог", title: "Цены и остатки", summary: "Цена и наличие по комплектациям", keywords: "sku артикул прайс позиции варианты наличие склад импорт excel xlsx", href: "/nz-console/positions", icon: "tag", roles: ["owner", "admin", "manager", "content"] },
  { group: "Каталог", title: "Категории", summary: "Разделы каталога и их порядок", keywords: "разделы группы", href: "/nz-console/categories", icon: "layers", roles: ["owner", "admin", "content"] },
  { group: "Покупатели", title: "Клиенты", summary: "Контакты и история покупок", keywords: "покупатели телефон лояльность vip", href: "/nz-console/users", icon: "user", roles: ["owner", "admin", "manager"] },
  { group: "Покупатели", title: "Отзывы и вопросы о товарах", summary: "Отзывы, оценки и вопросы по моделям", keywords: "модерация отзывы рейтинг", href: "/nz-console/community", icon: "heart", roles: ["owner", "admin", "content", "support"] },
  { group: "Витрина", title: "Редактор сайта", summary: "Страницы, баннеры и внешний вид", keywords: "логотип бренд фото баннер seo контакты", href: "/nz-console/site-editor", icon: "sparkles", roles: ["owner", "admin", "content"] },
  { group: "Витрина", title: "Частые вопросы", summary: "Справочные статьи для покупателей", keywords: "faq ответы справка", href: "/nz-console/faq", icon: "book", roles: ["owner", "admin", "content", "support"] },
  { group: "Витрина", title: "Сервис и поддержка", summary: "Тексты сервиса и подсказки в чате", keywords: "помощь faq преимущества темы", href: "/nz-console/support-content", icon: "phone", roles: ["owner", "admin", "content", "support"] },
  { group: "Управление", title: "Промокоды", summary: "Коды скидок и условия применения", keywords: "акции скидки купоны", href: "/nz-console/promocodes", icon: "tag", roles: ["owner", "admin", "manager"] },
  { group: "Управление", title: "Документы и реквизиты", summary: "Реквизиты магазина и документы", keywords: "юридические оферта политика инн", href: "/nz-console/legal", icon: "shield", roles: ["owner"] },
  { group: "Управление", title: "Настройки и сотрудники", summary: "Доступ, интеграции и доставка", keywords: "доставка зоны уведомления администраторы роли права", href: "/nz-console/settings", icon: "filter", roles: ["owner"] },
] as const;

export type AdminNavigationItem = (typeof adminNavigation)[number];

export function allowedAdminNavigation(roles: AdminRole[]) {
  return adminNavigation.filter(item => roles.some(role => (item.roles as readonly string[]).includes(role)));
}

export function searchAdminNavigation(items: readonly AdminNavigationItem[], query: string) {
  const words = query.toLocaleLowerCase("ru").trim().split(/\s+/).filter(Boolean);
  return items.filter(item => {
    const index = `${item.title} ${item.group} ${item.summary} ${item.keywords}`.toLocaleLowerCase("ru");
    return words.every(word => index.includes(word));
  });
}
