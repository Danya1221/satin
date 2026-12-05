import "server-only";
import type { Metadata } from "next";
import { cache } from "react";
import { getSiteEditorSettings } from "@/lib/site-settings-db";

const defaultOrigin = "https://satin-web-production-8f3d39b1.up.railway.app";

export function siteOrigin(): string {
  const configured = process.env.SITE_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
    } catch {}
  }
  return defaultOrigin;
}

export function siteUrl(path: string): string {
  return new URL(path, siteOrigin()).href;
}

export const getSeoSettings = cache(() => getSiteEditorSettings().catch(() => null));

export function seoText(value: string | undefined, max = 165): string {
  const text = value?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() ?? "";
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${lastSpace > max * 0.7 ? cut.slice(0, lastSpace) : cut}…`;
}

export function seoImage(value?: string): string | undefined {
  if (!value || !/^(?:\/(?!\/)|https?:\/\/)/i.test(value)) return undefined;
  try { return siteUrl(value); } catch { return undefined; }
}

export const noIndex: Metadata = { robots: { index: false, follow: true } };

export async function pageMetadata(input: {
  path: string;
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  index?: boolean;
}): Promise<Metadata> {
  const settings = await getSeoSettings();
  const siteName = settings?.branding.storeName?.trim() || "Quantumm";
  const title = seoText(input.title, 85);
  const description = seoText(input.description);
  const image = seoImage(input.image) ?? siteUrl("/quantumm-icon-512.png");
  return {
    title,
    description,
    alternates: { canonical: siteUrl(input.path) },
    ...(input.index === false ? noIndex : {}),
    openGraph: {
      type: "website", locale: "ru_RU", siteName, title, description,
      url: siteUrl(input.path), images: [{ url: image, alt: input.imageAlt || siteName }],
    },
    twitter: { card: input.image ? "summary_large_image" : "summary", title, description, images: [image] },
  };
}

export const publicPages = {
  "/catalog": ["Каталог техники и электроники", "Смартфоны, ноутбуки, планшеты, наушники, телевизоры и другая техника. Сравните модели, комплектации и цены."],
  "/new": ["Новинки техники и электроники", "Новые модели смартфонов, ноутбуков, планшетов, наушников и другой техники. Посмотрите доступные комплектации и цены."],
  "/help": ["Помощь покупателям", "Как оформить заказ, выбрать способ доставки и связаться с поддержкой магазина."],
  "/faq": ["Частые вопросы покупателей", "Ответы на вопросы о выборе техники, заказах, оплате, доставке и гарантии."],
  "/contacts": ["Контакты и реквизиты магазина", "Как связаться с магазином техники. Контакты продавца, поддержка покупателей и реквизиты."],
  "/delivery": ["Доставка и самовывоз", "Информация о способах получения техники, курьерской доставке, самовывозе и пунктах выдачи."],
  "/payment": ["Оплата заказа", "Доступные способы оплаты техники, информация о стоимости заказа и документах о покупке."],
  "/returns": ["Возврат и гарантия", "Условия возврата техники и гарантийного обслуживания. Как обратиться в магазин после покупки."],
} as const;

const documentPages = {
  "/offer": ["Условия продажи", "Условия оформления, оплаты и получения розничных заказов в магазине техники."],
  "/privacy": ["Политика обработки персональных данных", "Какие данные обрабатывает магазин и как обратиться по вопросам их обработки."],
  "/consent": ["Согласие на обработку персональных данных", "Условия согласия при оформлении заказа, регистрации или обращении в поддержку."],
  "/cookies": ["Файлы cookie и локальное хранилище", "Как магазин использует файлы cookie и локальное хранилище браузера."],
} as const;

export function standardPageMetadata(path: keyof typeof publicPages | keyof typeof documentPages) {
  const [title, description] = { ...publicPages, ...documentPages }[path];
  return pageMetadata({ path, title, description });
}

type SearchParams = Record<string, string | string[] | undefined>;
const catalogFilterKeys = ["brand", "model", "memory", "color", "sim", "availability", "status", "priceFrom", "priceTo", "search", "q", "sort", "popular"];

export function catalogHasFilters(query: SearchParams): boolean {
  return catalogFilterKeys.some(key => Boolean(query[key]?.length));
}

export function seoQueryString(query: SearchParams) {
  const params = new URLSearchParams();
  for (const [key, values] of Object.entries(query)) {
    if (values === undefined) continue;
    for (const value of Array.isArray(values) ? values : [values]) params.append(key, value);
  }
  return params;
}
