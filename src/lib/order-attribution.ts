type Visit = {
  source: string;
  medium: string;
  campaign: string;
  content: string;
  term: string;
  referrer: string;
  landing: string;
};

export type OrderAttribution = { kind: "manual" } | { kind: "storefront"; first: Visit; last: Visit };

function text(value: unknown, limit = 120): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, limit) : "";
}

function host(value: unknown): string {
  const candidate = text(value).toLowerCase().replace(/^www\./, "");
  return /^[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(candidate) ? candidate : "";
}

function landingPath(value: unknown): string {
  const path = text(value, 360).split(/[?#]/, 1)[0];
  return /^\/(?!\/)/.test(path) && !path.includes("\\") ? path : "/";
}

function normalizeVisit(value: unknown): Visit | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  const source = text(data.source).toLowerCase();
  const medium = text(data.medium, 60).toLowerCase();
  if (!source || !medium) return null;
  return {
    source, medium,
    campaign: text(data.campaign),
    content: text(data.content),
    term: text(data.term),
    referrer: host(data.referrer),
    landing: landingPath(data.landing),
  };
}

export function readOrderAttribution(value: unknown): OrderAttribution | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (data.kind === "manual") return { kind: "manual" };
  if (data.kind !== "storefront") return null;
  const first = normalizeVisit(data.first);
  const last = normalizeVisit(data.last);
  return first && last ? { kind: "storefront", first, last } : null;
}

function inferSource(referrer: string): { source: string; medium: string } {
  if (/^(?:[a-z0-9-]+\.)*google\.(?:[a-z]{2,3}|com\.[a-z]{2}|co\.[a-z]{2})$/.test(referrer)) return { source: "google", medium: "organic" };
  if (/^(?:[a-z0-9-]+\.)*yandex\.(ru|com|by|kz|uz|net)$/.test(referrer) || referrer === "ya.ru") return { source: "yandex", medium: "organic" };
  if (referrer === "t.me" || referrer === "telegram.me" || referrer.endsWith(".telegram.org")) return { source: "telegram", medium: "social" };
  if (referrer === "vk.com" || referrer === "vk.ru" || referrer.endsWith(".vk.com")) return { source: "vk", medium: "social" };
  if (!referrer) return { source: "direct", medium: "direct" };
  return { source: referrer, medium: "referral" };
}

export function attributeVisit(url: URL, referrerUrl: string, previous: OrderAttribution | null): OrderAttribution {
  let referrer = "";
  try {
    const from = new URL(referrerUrl);
    if (from.origin !== url.origin && host(from.hostname) !== host(url.hostname)) referrer = host(from.hostname);
  } catch {}

  const params = url.searchParams;
  const adSource = params.has("yclid") ? "yandex"
    : ["gclid", "gbraid", "wbraid"].some(key => params.has(key)) ? "google"
    : params.has("vk_click_id") ? "vk" : "";
  const tagged = ["source", "medium", "campaign", "content", "term"].some(key => params.get(`utm_${key}`)?.trim());
  const saved = previous?.kind === "storefront" ? previous : null;
  if (saved && !tagged && !referrer && !adSource) return saved;

  const inferred = inferSource(referrer);
  const visit = normalizeVisit({
    source: text(params.get("utm_source")) || adSource || (tagged && !referrer ? "unknown" : inferred.source),
    medium: text(params.get("utm_medium")) || (adSource ? "cpc" : tagged ? "campaign" : inferred.medium),
    campaign: params.get("utm_campaign"),
    content: params.get("utm_content"),
    term: params.get("utm_term"),
    referrer,
    landing: url.pathname,
  })!;
  return { kind: "storefront", first: saved?.first ?? visit, last: visit };
}

const sourceNames: Record<string, string> = {
  yandex: "Яндекс", google: "Google", vk: "ВКонтакте", telegram: "Telegram", tg: "Telegram", direct: "Прямой / без источника", unknown: "Источник меток не указан",
};
const mediumNames: Record<string, string> = {
  organic: "поиск", cpc: "платная реклама", ppc: "платная реклама", paid: "платная реклама",
  paid_social: "платная реклама", social: "соцсети", referral: "ссылка с сайта",
  email: "рассылка", campaign: "кампания", direct: "",
};

export function describeOrderSource(value: unknown) {
  const attribution = readOrderAttribution(value);
  if (attribution?.kind === "manual") return { label: "Введён вручную", campaign: "" };
  if (!attribution) return { label: "Нет данных", campaign: "" };
  const { source, medium, campaign } = attribution.last;
  const displaySource = Object.hasOwn(sourceNames, source) ? sourceNames[source] : source;
  const displayMedium = Object.hasOwn(mediumNames, medium) ? mediumNames[medium] : medium;
  const label = [displaySource, displayMedium].filter(Boolean).join(" · ");
  return { label, campaign };
}
