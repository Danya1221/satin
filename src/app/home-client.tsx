"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { CategoryGlyph } from "@/components/category-glyph";
import { categoryArtwork, DEFAULT_HERO_ARTWORK } from "@/lib/category-artwork";
import { SiteFooter } from "@/components/site-footer";
import { StoreIcon, type StoreIconName } from "@/components/store-icon";
import { ProductCarousel } from "@/components/product-carousel";
import { productImage, StoreProductCard } from "@/components/store-product-card";
import StoreImage from "@/components/store-image";
import { categoryPath, productPath, safeStoreHref } from "@/lib/route-paths";
import { useTheme } from "@/components/theme-provider";
import { WinterHeroArtwork, useStoreSeason } from "@/components/seasonal-decor";
import type { SeasonalMode } from "@/lib/store-seasons";

type HomeCategory = {
 id: string;
 slug: string;
 name: string;
 description: string;
 href: string;
 image?: string;
};

type HomeProduct = {
 slug: string;
 name: string;
 brand?: string;
 category?: string;
 categoryName?: string;
 price: string;
 priceMax?: string;
 shortDescription?: string;
 image?: string;
 promoImage?: string;
 images?: string[];
 imageTones?: Record<string, string>;
 colors: string[];
 isNew?: boolean;
 isPopular?: boolean;
};

type HomePageBlock = {
 id: string;
 pageKey: string;
 type: string;
 title: string;
 description: string;
 enabled: boolean;
 sortOrder: number;
 settings?: Record<string, string | number | boolean | null>;
};

type HomeBanner = {
 id: string;
 adminTitle: string;
 label: string;
 title: string;
 subtitle: string;
 description: string;
 buttonText: string;
 buttonHref: string;
 secondaryButtonText?: string;
 secondaryButtonHref?: string;
 imageLight: string;
 imageDark: string;
 imageMobile: string;
 placement: string;
 tone: string;
 layout: string;
 titleSize?: string;
 textSize?: string;
 enabled: boolean;
 sortOrder: number;
};

type HomeBenefit = {
 id: string;
 title: string;
 description: string;
 icon: string;
 image: string;
 href: string;
 enabled: boolean;
 sortOrder: number;
};

type HomeBlockSetting = {
 id: string;
 enabled: boolean;
 order: number;
};

type PublicSiteSettings = {
 seasonalMode?: SeasonalMode;
 branding?: {
 storeName?: string;
 logoLight?: string;
 logoDark?: string;
 };
 contacts?: {
 phone?: string;
 phoneText?: string;
 email?: string;
 emailText?: string;
 telegram?: string;
 telegramText?: string;
 };
 homeBlocks?: HomeBlockSetting[];
};

export type HomePayload = {
 categories?: HomeCategory[];
 products?: HomeProduct[];
 popularProducts?: HomeProduct[];
 newArrivals?: HomeProduct[];
 pageBlocks?: HomePageBlock[];
 siteSettings?: PublicSiteSettings;
 banners?: HomeBanner[];
 benefits?: HomeBenefit[];
};

const defaultBlocks: HomePageBlock[] = [
  { id: "hero", pageKey: "home", type: "hero", title: "Главная", description: "", enabled: true, sortOrder: 10 },
  { id: "categories", pageKey: "home", type: "category-grid", title: "Категории", description: "", enabled: true, sortOrder: 20 },
  { id: "benefits", pageKey: "home", type: "benefits", title: "Преимущества", description: "", enabled: true, sortOrder: 25 },
  { id: "popular-products", pageKey: "home", type: "popular-products", title: "Популярное", description: "", enabled: true, sortOrder: 30 },
  { id: "new-arrivals", pageKey: "home", type: "new-arrivals", title: "Новинки", description: "", enabled: true, sortOrder: 40 },
  { id: "support", pageKey: "home", type: "support", title: "Помощь", description: "", enabled: true, sortOrder: 60 },
];

type BlockSettings = NonNullable<HomePageBlock["settings"]>;
function text(settings: BlockSettings, key: string, fallback = "") { const value = settings[key]; return typeof value === "string" && value.trim() ? value : fallback; }
function limit(settings: BlockSettings, fallback: number) { const number = Number(settings.limit ?? fallback); return Number.isFinite(number) ? Math.max(0, Math.min(48, number)) : fallback; }

export default function Home({ initialData = {} }: { initialData?: HomePayload }) {
  const [data, setData] = useState(initialData);
  const winter = useStoreSeason(data.siteSettings?.seasonalMode ?? "off") === "winter";
  const hasInitialData = Boolean(initialData.products?.length || initialData.categories?.length || initialData.banners?.length);
  useEffect(() => {

    const controller = new AbortController();
    const reload = () => fetch("/api/home", { cache: "no-store", signal: controller.signal })
      .then(async response => response.ok ? response.json() : null)
      .then(payload => { if (payload) setData(payload); })
      .catch(() => undefined);
    if (!hasInitialData) void reload();
    const storage = (event: StorageEvent) => { if (event.key === "store-settings-updated") void reload(); };
    window.addEventListener("store-settings-updated", reload); window.addEventListener("storage", storage);
    return () => { controller.abort(); window.removeEventListener("store-settings-updated", reload); window.removeEventListener("storage", storage); };
  }, [hasInitialData]);
  const blocks = (data.pageBlocks ?? defaultBlocks)
    .filter(block => block.enabled).sort((a, b) => a.sortOrder - b.sortOrder);
  const primaryHeroId = blocks.find(block => (block.type || block.id) === "hero")?.id;
  return <main className="storefront storefront-home min-h-screen"><div className="storefront-shell">
    <SiteHeader initialCategories={data.categories} initialSettings={data.siteSettings} />
    {blocks.map(block => <HomeModule key={block.id} block={block} data={data} winter={winter && primaryHeroId === block.id} />)}
    <SiteFooter initialSettings={data.siteSettings} />
  </div></main>;
}

export function HomeModule({ block, data, winter }: { block: HomePageBlock; data: HomePayload; winter?: boolean }) {
  const settings = block.settings ?? {};
  const type = block.type || block.id;
  const all = (data.products ?? []).filter(product => product.slug !== "catalog");
  const popular = (data.popularProducts ?? all.filter(product => product.isPopular)).filter(product => product.slug !== "catalog");
  const arrivals = (data.newArrivals ?? all.filter(product => product.isNew)).filter(product => product.slug !== "catalog");
  const banners = (data.banners ?? []).filter(banner => banner.enabled);
  if (type === "hero") return <Hero banners={banners.filter(banner => !banner.placement || banner.placement === "home" || banner.placement === "hero")} settings={settings} categories={data.categories} winter={winter} />;
  if (type === "benefits") {
    const benefits = (data.benefits ?? []).filter(benefit => benefit.enabled).slice(0, limit(settings, 4));
    if (!benefits.length) return null;
    return block.pageKey === "home" ? <StudioBenefits benefits={benefits} settings={settings} /> : <section className="store-section" data-benefit-style={text(settings, "style", "cards")}>{text(settings, "title") && <SectionHead title={text(settings, "title")} subtitle={text(settings, "subtitle")} />}<Benefits benefits={benefits} /></section>;
  }
  if (type === "categories" || type === "category-grid") {
    const categories = (data.categories ?? []).slice(0, limit(settings, 12));
    if (!categories.length) return null;
    return block.pageKey === "home" ? <StudioCategoryGallery categories={categories} products={all} settings={settings} /> : <CategoryRail categories={categories} settings={settings} />;
  }
  if (type === "popular-products" || type === "product-carousel") {
    const filter = text(settings, "filter", "all");
    const source = type === "popular-products" || filter === "popular" ? popular : filter === "new" ? arrivals : all;
    return <ProductCarousel title={text(settings, "title", type === "popular-products" ? "В центре внимания" : "Из нашего каталога")} subtitle={text(settings, "subtitle")} products={source.slice(0, limit(settings, 12))} actionLabel={settings.showButton === false ? "" : text(settings, "buttonText", "Смотреть все")} actionHref={text(settings, "buttonHref", type === "popular-products" ? "/catalog?popular=1" : "/catalog")} />;
  }
  if (type === "new-arrivals") {
    if (!arrivals.length) return null;
    const home = block.pageKey === "home";
    const subtitle = text(settings, "subtitle");
    return <section className={home ? "store-section studio-arrivals" : "store-section"}><SectionHead eyebrow={home ? undefined : "Новое и интересное"} title={text(settings, "title", home ? "Новинки" : "Знакомьтесь. Ваши новые любимые.")} subtitle={home && subtitle === "Техника, которая только появилась" ? undefined : subtitle} action={settings.showButton === false ? undefined : { text: text(settings, "buttonText", "Все новинки"), href: text(settings, "buttonHref", "/new") }} />
      <div className="store-new-grid">{arrivals.slice(0, block.pageKey === "new" ? Math.max(1, Number(settings.limit) || 24) : limit(settings, 3)).map(product => <Link className="store-new-card" href={productPath(product.slug)} key={product.slug}>
        <div className="store-new-media">{product.promoImage || productImage(product) ? <StoreImage src={product.promoImage || productImage(product)} alt={product.name} width={600} height={450} sizes={home ? "(max-width: 639px) 46vw, 33vw" : "(max-width: 639px) 78vw, 33vw"} /> : <StoreIcon name="sparkles" />}</div>
        <div className="store-new-content">{!home && <span className="store-eyebrow">{product.brand || product.categoryName || "Новое в каталоге"}</span>}<h3>{product.name}</h3>{!home && product.shortDescription && <p>{product.shortDescription}</p>}<span className="store-text-link">{product.price || "Подробнее"}<StoreIcon name="arrow" /></span></div>
      </Link>)}</div>
    </section>;
  }
  if (type === "support") return <Support settings={settings} />;
  if (type === "promo-banner") {
    const banner = text(settings, "bannerId") ? banners.find(item => item.id === settings.bannerId) : undefined;
    if (banner) return <div className="store-section"><Hero banners={[banner]} secondary /></div>;
    return <EditorialBlock settings={settings} />;
  }
  if (type === "text-image") return <EditorialBlock settings={settings} />;
  return null;
}

const studioArt = "/images/quantumm/studio";
const studioHighlights = [
  { slug: "smartphones", art: "phone-silver", tone: "cream", detail: "Флагманы и больше" },
  { slug: "laptops", art: "laptop-blue", tone: "ink", detail: "Работа, учёба, творчество" },
  { slug: "headphones", art: "headphones-violet", tone: "blue", detail: "Музыка без компромиссов" },
];
const studioSelections = [
  { topic: "phones", category: "smartphones", title: "Мобильная свобода", art: "phone-silver", tone: "cream" },
  { topic: "work", category: "laptops", title: "Работа везде", art: "laptop-blue", tone: "ink" },
  { topic: "music", category: "headphones", title: "Чистый звук", art: "headphones-blue", tone: "blue-dark" },
  { topic: "home", category: "home", title: "Техника для дома", art: "speaker", tone: "cream" },
];

const studioTopics: { id: string; label: string; icon: StoreIconName; featured: string[]; categories: string[] }[] = [
  { id: "work", label: "Для работы", icon: "sparkles",
    featured: ["macbook-air-13-m5", "macbook-air-15-m5", "macbook-pro-14-m5", "ipad-air-13-m4"], categories: ["laptops", "monitors"] },
  { id: "games", label: "Для игр", icon: "grid",
    featured: ["poco-f8-ultra", "xiaomi-pad-8", "poco-f8-pro", "ipad-pro-11-m5", "poco-x8-pro", "samsung-galaxy-s26-ultra"], categories: ["gaming"] },
  { id: "sport", label: "Для спорта", icon: "check",
    featured: ["apple-watch-series-12", "airpods-pro-3"], categories: ["watches"] },
  { id: "home", label: "Для дома", icon: "home",
    featured: ["xiaomi-robot-vacuum-s40", "ipad-a16", "xiaomi-pad-8"], categories: ["home", "vacuums", "tv"] },
  { id: "study", label: "Для учёбы", icon: "card",
    featured: ["macbook-neo-a18-pro", "ipad-a16", "macbook-air-13-m4", "ipad-air-11-m4", "xiaomi-pad-8", "ipad-mini-a17-pro"], categories: ["tablets"] },
  { id: "travel", label: "В поездку", icon: "bag",
    featured: ["ipad-mini-a17-pro", "iphone-air", "airpods-pro-3", "macbook-air-13-m5", "ipad-mini-a20-pro", "samsung-galaxy-s26"], categories: [] },
  { id: "photo", label: "Для фото и видео", icon: "sun",
    featured: ["xiaomi-17-ultra", "iphone-17-pro-max", "samsung-galaxy-s26-ultra", "iphone-18-pro-max", "iphone-18-pro", "iphone-17-pro", "xiaomi-18-pro-max", "iphone-16-pro-max"], categories: ["photo", "cameras"] },
  { id: "music", label: "Для музыки", icon: "help", featured: [], categories: ["headphones"] },
  { id: "phones", label: "Смартфоны", icon: "phone", featured: [], categories: ["smartphones"] },
];

const interestPageSize = 4;

function StudioInterests({ categories, products }: { categories: HomeCategory[]; products: HomeProduct[] }) {
  const id = useId();
  const [selected, setSelected] = useState("");
  const [visible, setVisible] = useState(interestPageSize);
  const topicButtons = useRef(new Map<string, HTMLButtonElement>());
  const bySlug = new Map(products.map(product => [product.slug, product]));
  const topics = studioTopics.map(topic => {
    const slugs = new Set(topic.featured);
    for (const product of bySlug.values()) {
      if (topic.categories.includes(product.category || "")) slugs.add(product.slug);
    }
    return { ...topic, products: [...slugs].flatMap(slug => bySlug.get(slug) ?? []) };
  }).filter(topic => topic.products.length > 0);
  const selections = studioSelections.filter(item => topics.some(topic => topic.id === item.topic));
  const active = topics.find(topic => topic.id === selected) ?? (selections.length ? undefined : topics[0]);

  function chooseTopic(topic: string) {
    setSelected(topic);
    setVisible(interestPageSize);
  }

  if (!topics.length) return null;

  return <section className="studio-selection" aria-labelledby={`${id}-title`}>
    <div className="studio-selection-head">
      <h2 id={`${id}-title`}>Найди своё<span>.</span></h2>
      <div className="studio-interest-topics" role="group" aria-label="Подборки по интересам">
        {selections.length > 0 && <button type="button" aria-pressed={!active} aria-controls={`${id}-results`} onClick={() => chooseTopic("")}>Все темы</button>}
        {topics.map(topic => <button key={topic.id} type="button" aria-pressed={active?.id === topic.id}
          aria-controls={`${id}-results`}
          ref={node => { if (node) topicButtons.current.set(topic.id, node); else topicButtons.current.delete(topic.id); }}
          onClick={() => chooseTopic(topic.id)}><StoreIcon name={topic.icon} />{topic.label}</button>)}
      </div>
    </div>
    <div id={`${id}-results`}>
      <p className="studio-interest-count" role="status">{active ? `${active.label} · показано ${Math.min(visible, active.products.length)} из ${active.products.length}` : ""}</p>
      {active ? <>
        <div className="studio-selection-grid studio-interest-products">
          {active.products.slice(0, visible).map(product => <StoreProductCard key={product.slug} product={product} />)}
        </div>
        {visible < active.products.length && <button className="studio-interest-more" type="button"
          onClick={() => setVisible(count => count + interestPageSize)}>Показать ещё <StoreIcon name="plus" /></button>}
      </> : selections.length > 0 && <div className="studio-selection-grid">
        {selections.map(item => {
          const image = categories.find(category => (category.slug || category.id) === item.category)?.image;
          return <button key={item.topic} type="button" className="studio-collection studio-small-collection"
            data-tone={item.tone} data-custom={Boolean(image)} onClick={() => {
              topicButtons.current.get(item.topic)?.focus({ preventScroll: true });
              chooseTopic(item.topic);
            }}>
            <img src={image || `${studioArt}/${item.art}.webp`} alt="" loading="lazy" decoding="async" width={600} height={600} />
            <span className="studio-collection-copy"><strong>{item.title}</strong><StoreIcon name="arrow" /></span>
          </button>;
        })}
      </div>}
    </div>
  </section>;
}

function StudioCategoryGallery({ categories, products, settings }: { categories: HomeCategory[]; products: HomeProduct[]; settings: BlockSettings }) {
  const find = (slug: string) => categories.find(category => (category.slug || category.id) === slug);
  const highlights = studioHighlights.filter(item => find(item.slug));
  return <div className="studio-category-gallery">
    {highlights.length > 0 && <section className="studio-highlights" aria-label="Главные направления каталога">
      {highlights.map(item => { const category = find(item.slug)!; return <Link key={item.slug} href={categoryPath(category.slug || category.id)} className="studio-collection" data-tone={item.tone} data-custom={Boolean(category.image)}>
        <img src={category.image || `${studioArt}/${item.art}.webp`} alt="" loading="lazy" decoding="async" width={600} height={600} />
        <div className="studio-collection-copy"><h2>{category.name}</h2><StoreIcon name="arrow" /><p>{category.description || item.detail}</p></div>
      </Link>; })}
    </section>}
    <StudioInterests categories={categories} products={products} />
    <StudioDirectory categories={categories} settings={settings} />
  </div>;
}

const directoryArtwork = new Map([
  ["smartphones", `${studioArt}/phone-silver.webp`],
  ["laptops", `${studioArt}/laptop-blue.webp`],
  ["tablets", "/images/quantumm/tablets.webp"],
  ["headphones", `${studioArt}/headphones-blue.webp`],
]);

function StudioDirectory({ categories, settings }: { categories: HomeCategory[]; settings: BlockSettings }) {
  const actionLabel = text(settings, "buttonText", "Весь каталог").replace(/\s*[→➜➡]+\s*$/, "");
  const configuredTitle = text(settings, "title", "Категории");
  const title = configuredTitle === "Выберите категорию" ? "Категории" : configuredTitle;
  const featured = categories.filter(category => directoryArtwork.has(category.slug || category.id));
  const index = categories.filter(category => !directoryArtwork.has(category.slug || category.id));
  return <section className="studio-directory" aria-label={title}>
    <div className="studio-directory-head"><div><h2>{title}</h2>{text(settings, "subtitle") && text(settings, "subtitle") !== "Выберите направление и найдите свой идеальный гаджет" && <p>{text(settings, "subtitle")}</p>}</div>
      {settings.showButton !== false && <Link href={safeStoreHref(text(settings, "buttonHref", "/catalog"))} className="studio-directory-action">{actionLabel === "Смотреть все категории" ? "Весь каталог" : actionLabel}<StoreIcon name="arrow" /></Link>}
    </div>
    <nav className="studio-directory-grid" data-split={featured.length > 0 && index.length > 0} aria-label="Все направления каталога">
      {featured.length > 0 && <div className="studio-directory-featured">{featured.map(category => {
        const slug = category.slug || category.id;
        return <Link className="studio-directory-item" key={category.id} href={categoryPath(slug)} data-art={slug} data-has-image={Boolean(category.image)}>
          <StoreImage className="studio-directory-art" src={category.image || directoryArtwork.get(slug)!} alt="" width={512} height={512} sizes="(max-width: 639px) 46vw, 23vw" />
          <span className="studio-directory-name">{category.name}<StoreIcon name="arrow" /></span>
        </Link>;
      })}</div>}
      {index.length > 0 && <div className="studio-directory-index">{index.map(category => {
        const slug = category.slug || category.id;
        return <Link className="studio-directory-item" key={category.id} href={categoryPath(slug)} data-has-image={Boolean(category.image)}>
          {category.image ? <StoreImage className="studio-directory-thumbnail" src={category.image} alt="" width={64} height={64} sizes="30px" /> : <CategoryGlyph slug={slug} />}
          <span className="studio-directory-name">{category.name}</span>
        </Link>;
      })}</div>}
    </nav>
  </section>;
}

function CategoryRail({ categories, settings }: { categories: HomeCategory[]; settings: BlockSettings }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ back: false, forward: categories.length > 1 });
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const update = () => setEdges({ back: el.scrollLeft > 2, forward: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(el);
    return () => { el.removeEventListener("scroll", update); observer?.disconnect(); };
  }, [categories.length]);
  function move(direction: number) {
    const el = rail.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(180, el.clientWidth * .82), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  return <section className="store-section showroom-categories" aria-label={text(settings, "title", "Категории")}>
    <div className="showroom-rail-head">
      <div className="showroom-rail-title"><span className="showroom-section-index">02 / CATALOG</span><h2>{text(settings, "title", "Выберите категорию")}</h2>{text(settings, "subtitle") && <p>{text(settings, "subtitle")}</p>}</div>
      <div className="showroom-rail-controls">
        <button className="showroom-rail-button" type="button" onClick={() => move(-1)} aria-label="Предыдущие категории" disabled={!edges.back}><StoreIcon name="back" /></button>
        <button className="showroom-rail-button" type="button" onClick={() => move(1)} aria-label="Следующие категории" disabled={!edges.forward}><StoreIcon name="arrow" /></button>
        {settings.showButton !== false && <Link href={safeStoreHref(text(settings, "buttonHref", "/catalog"))} className="showroom-rail-all">{text(settings, "buttonText", "Весь каталог").replace(/\s*[→➜➡]+\s*$/, "")}<StoreIcon name="arrow" /></Link>}
      </div>
    </div>
    <div ref={rail} className="store-categories showroom-rail" aria-label="Разделы каталога">
      {categories.map((category, index) => {
        const artwork = categoryArtwork(category.slug || category.id);
        const source = category.image || artwork;
        return <Link key={category.id} className="store-category" data-has-image={Boolean(category.image)} data-artwork={!category.image && Boolean(artwork)} href={categoryPath(category.slug || category.id)}>
          <div className="store-category-image">{source ? <StoreImage src={source} alt="" width={120} height={120} sizes="64px" /> : <CategoryGlyph slug={category.slug || category.id} />}</div>
          <div className="store-category-caption"><div><span className="showroom-category-number">{String(index + 1).padStart(2, "0")}</span><strong>{category.name}</strong></div><span className="store-category-arrow"><StoreIcon name="arrow" /></span></div>
        </Link>;
      })}
    </div>
  </section>;
}

function SectionHead({ eyebrow, title, subtitle, action }: { eyebrow?: string; title: string; subtitle?: string; action?: { text: string; href: string } }) {
  return <div className="store-section-head"><div>{eyebrow && <span className="store-eyebrow">{eyebrow}</span>}<h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action && <Link href={safeStoreHref(action.href)} className="store-text-link">{action.text.replace(/\s*[→➜➡]+\s*$/, "")}<StoreIcon name="arrow" /></Link>}</div>;
}

function Hero({ banners, secondary = false, settings = {}, categories = [], winter = false }: { banners: HomeBanner[]; secondary?: boolean; settings?: BlockSettings; categories?: HomeCategory[]; winter?: boolean }) {
  const { dark } = useTheme();
  const [active, setActive] = useState(0);
  const [paused,setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const slides = [...banners].sort((a, b) => a.sortOrder - b.sortOrder);
  useEffect(() => {
    if (settings.autoplay === false || paused || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => { if (!document.hidden) setActive(value => (value + 1) % slides.length); }, Math.max(3, Math.min(30, Number(settings.interval)||6))*1000);
    return () => window.clearInterval(timer);
  }, [slides.length, settings.autoplay, settings.interval, paused]);
  const banner = slides[Math.min(active, Math.max(0, slides.length - 1))];
  const image = banner ? (dark ? banner.imageDark || banner.imageLight : banner.imageLight || banner.imageDark) || banner.imageMobile || DEFAULT_HERO_ARTWORK : DEFAULT_HERO_ARTWORK;
  const title = text(settings, "title", banner?.title || banner?.adminTitle);
  const Heading = secondary ? "h2" : "h1";
  function next(direction: number) { if (slides.length > 1) setActive(current => (current + direction + slides.length) % slides.length); }
  // The stock hero gets the new editorial composition. Uploaded banners and multi-slide promos keep their original editor-controlled carousel.
  if (!secondary && slides.length <= 1 && image === DEFAULT_HERO_ARTWORK && !banner?.imageMobile) {
    const heading = title || "Техника. По-твоему.";
    const categoryHref = (slug: string) => categories.some(category => (category.slug || category.id) === slug) ? categoryPath(slug) : "/catalog";
    return <section className="studio-intro" data-winter={winter || undefined} aria-label={heading}>
      <div className="studio-intro-copy">
        {winter && <WinterHeroArtwork />}
        <div className={winter ? "studio-winter-hero-copy" : "contents"}>
        <span className="studio-intro-label" data-default-label={!banner?.label || banner.label === "Современная электроника" || undefined}>{banner?.label || "Современная электроника"}<i /></span>
        <h1>{heading === "Техника. По-твоему." ? <>Техника.<br /><em>По-твоему.</em></> : heading}</h1>
        <p>{text(settings, "subtitle", banner?.subtitle || banner?.description || "Современная электроника для твоего ритма.")}</p>
        <div className="studio-intro-actions">{settings.showButton !== false && (!banner || Boolean(text(settings, "buttonText", banner.buttonText))) && <Link className="store-button studio-intro-cta" href={safeStoreHref(text(settings,"buttonHref",banner?.buttonHref || "/catalog"))}>{text(settings,"buttonText",banner?.buttonText || "Открыть каталог")}<StoreIcon name="arrow" /></Link>}{settings.showSecondaryButton !== false && banner?.secondaryButtonText && <Link className="studio-intro-help" href={safeStoreHref(banner.secondaryButtonHref, "/help")}>{banner.secondaryButtonText} <StoreIcon name="arrow" /></Link>}</div>
        </div>
      </div>
      <Link className="studio-feature studio-feature-phone" href={categoryHref("smartphones")} aria-label="Смартфоны — в каталог"><img src={`${studioArt}/phone-orange.webp`} alt="" width={720} height={720} fetchPriority="high" decoding="async" /><span>Мобильная<br />техника<i /></span><StoreIcon name="arrow" /></Link>
      <Link className="studio-feature studio-feature-audio" href={categoryHref("headphones")} aria-label="Наушники — в каталог"><img src={`${studioArt}/headphones-blue.webp`} alt="" width={720} height={720} fetchPriority="high" decoding="async" /><span>Премиум-<br />звук<i /></span><StoreIcon name="arrow" /></Link>
    </section>;
  }
  return <section className="store-hero" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={event => {if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);}} data-primary={!secondary} data-editorial={image === DEFAULT_HERO_ARTWORK} data-slides={slides.length} data-layout={banner?.layout || "image-bg"} data-title-size={banner?.titleSize} data-text-size={banner?.textSize} aria-roledescription={slides.length > 1 ? "карусель" : undefined} aria-label={title || "Техника для вашего ритма жизни"} onTouchStart={event => { touchX.current = event.touches[0].clientX; }} onTouchEnd={event => { if (touchX.current !== null && Math.abs(touchX.current - event.changedTouches[0].clientX) > 65) next(touchX.current > event.changedTouches[0].clientX ? 1 : -1); touchX.current = null; }}>
    <picture className="store-hero-media">{banner?.imageMobile && <source media="(max-width: 639px)" srcSet={banner.imageMobile} />}<img src={image} alt="" width={1600} height={900} fetchPriority={secondary ? "auto" : "high"} loading={secondary ? "lazy" : "eager"} decoding="async" /></picture>
    <div className="store-hero-content"><span className="store-eyebrow">{banner?.label || "Технологии. С характером."}</span>
      <Heading>{title === "Вне привычного." || !title ? <>Вне <em>привычного.</em></> : title}</Heading>
      <p className="store-hero-description">{text(settings, "subtitle", banner?.subtitle || banner?.description || "Для больших планов, любимой музыки и всего, что делает ваш день особенным.")}</p>
      <div className="store-hero-actions">{settings.showButton !== false && (!banner || Boolean(text(settings,"buttonText",banner.buttonText))) && <Link href={safeStoreHref(text(settings, "buttonHref", banner?.buttonHref || "/catalog"))} className="store-button">{text(settings, "buttonText", banner?.buttonText || "Выбрать своё")}<StoreIcon name="arrow" /></Link>}{settings.showSecondaryButton !== false && (banner?.secondaryButtonText ? <Link href={safeStoreHref(banner.secondaryButtonHref, "/help")} className="store-text-link">{banner.secondaryButtonText}</Link> : !banner && <Link href="/new" className="store-text-link">Смотреть новинки</Link>)}</div>
    </div>
    {!secondary && image === DEFAULT_HERO_ARTWORK && <div className="showroom-hero-meta" aria-hidden="true"><span>01 / 2026</span><span>QUANTUMM <i /> DIGITAL SHOWROOM</span></div>}
    <div className="store-hero-bottom" hidden={slides.length <= 1}><span>{banner ? banner.label || "Избранное из нашего каталога" : "Ваш ритм. Ваш выбор."}</span>{slides.length > 1 && <div className="store-hero-pagination" aria-label="Выбор баннера"><span className="store-slide-count">{Math.min(active + 1, slides.length)} / {slides.length}</span><button type="button" onClick={() => next(-1)} aria-label="Предыдущий баннер" className="store-hero-prev"><StoreIcon name="back" /></button>{slides.map((slide, index) => <button key={slide.id} type="button" aria-current={index === Math.min(active, slides.length - 1)} aria-label={`Баннер ${index + 1}: ${slide.title || slide.adminTitle}`} onClick={() => setActive(index)} />)}<button type="button" onClick={() => next(1)} aria-label="Следующий баннер" className="store-hero-next"><StoreIcon name="arrow" /></button></div>}</div>
  </section>;
}

function Benefits({ benefits }: { benefits: HomeBenefit[] }) {
  if (!benefits.length) return null;
  const icons: StoreIconName[] = ["check", "bag", "help", "sparkles"];
  return <div className="store-benefits" aria-label="Преимущества магазина">{benefits.map((benefit, index) => {
    const content = <>{benefit.image ? <img src={benefit.image} alt="" width={28} height={28} loading="lazy" /> : <StoreIcon name={icons[index % icons.length]} />}<div><h3>{benefit.title}</h3>{benefit.description && <p>{benefit.description}</p>}</div></>;
    return benefit.href ? <Link className="store-benefit" key={benefit.id} href={safeStoreHref(benefit.href)}>{content}</Link> : <div className="store-benefit" key={benefit.id}>{content}</div>;
  })}</div>;
}

function benefitIcon(title: string): StoreIconName {
  if (/гаранти|оригинал|защит/i.test(title)) return "shield";
  if (/достав|логист/i.test(title)) return "truck";
  if (/оплат|платеж/i.test(title)) return "card";
  if (/поддерж|помощ/i.test(title)) return "help";
  return "check";
}

function StudioBenefits({ benefits, settings }: { benefits: HomeBenefit[]; settings: BlockSettings }) {
  const configuredTitle = text(settings, "title", "Преимущества");
  const title = configuredTitle === "Преимущества" ? "Покупайте уверенно" : configuredTitle;
  const subtitle = text(settings, "subtitle");
  const customSubtitle = subtitle && subtitle !== "Почему выбирают Quantumm" ? subtitle : "";
  const compact = (configuredTitle === "Преимущества" || configuredTitle === "Покупайте уверенно") && !customSubtitle;
  return <section className="studio-trust" aria-label={title} data-compact={compact}>
    {!compact && <div className="studio-trust-intro"><h2>{title}</h2>{customSubtitle && <p>{customSubtitle}</p>}</div>}
    <div className="studio-trust-grid" data-count={benefits.length} data-style={text(settings,"style","cards")} aria-label="Преимущества магазина">
      {benefits.map(benefit => {
        const content = <><span className="studio-trust-icon">{benefit.image ? <img src={benefit.image} alt="" width={30} height={30} loading="lazy" /> : <StoreIcon name={benefitIcon(benefit.title)} />}</span><div className="studio-trust-copy"><h3>{benefit.title}</h3>{benefit.description && <p className={compact ? "sr-only" : undefined}>{benefit.description}</p>}</div>{benefit.href && <StoreIcon className="studio-trust-arrow" name="arrow" />}</>;
        return benefit.href ? <Link className="studio-trust-card" key={benefit.id} href={safeStoreHref(benefit.href)}>{content}</Link> : <div className="studio-trust-card" key={benefit.id}>{content}</div>;
      })}
    </div>
  </section>;
}

function EditorialBlock({ settings }: { settings: BlockSettings }) {
  const { dark } = useTheme();
  const title = text(settings, "title");
  const description = text(settings, "text", text(settings, "description", text(settings, "subtitle")));
  const image = text(settings, dark ? "imageDark" : "imageLight", text(settings, "image"));
  if (!title && !description && !image) return null;
  return <section className="store-section store-editor-block" data-side={text(settings, "imageSide", "right")} data-tone={text(settings, "tone")} data-layout={text(settings, "layout", "split")} style={{ minHeight: Math.max(0, Math.min(700, Number(settings.height) || 0)) }}><div>{text(settings, "eyebrow") && <span className="store-eyebrow">{text(settings, "eyebrow", text(settings, "label"))}</span>}{title && <h2>{title}</h2>}{description && <p>{description}</p>}{settings.showButton !== false && text(settings, "buttonText") && <Link className="store-button" href={safeStoreHref(text(settings, "buttonHref", "/catalog"))}>{text(settings, "buttonText")}<StoreIcon name="arrow" /></Link>}</div>{image && <StoreImage src={image} alt={text(settings, "imageAlt", title)} width={700} height={500} style={{ objectFit: text(settings, "imageFit") === "cover" ? "cover" : "contain" }} />}</section>;
}

function Support({ settings }: { settings: BlockSettings }) {
  const configuredTitle = text(settings, "title", "Сервис и поддержка");
  const title = configuredTitle === "Сервис и поддержка" ? "Нужна помощь с выбором?" : configuredTitle;
  const configuredSubtitle = text(settings, "subtitle", "Поможем с выбором и заказом.");
  const subtitle = configuredSubtitle === "Поможем с выбором и заказом." ? "Подскажем и ответим на вопросы." : configuredSubtitle;
  return <section className="studio-service" aria-label={title}>
    <span className="studio-service-emblem" aria-hidden="true"><StoreIcon name="help" /></span>
    <div className="studio-service-intro"><h2>{title}</h2><p>{subtitle}</p></div>
    <div className="studio-service-actions"><Link href="/help" className="studio-directory-action studio-service-cta">Связаться с нами<StoreIcon name="arrow" /></Link><Link href="/faq" className="studio-service-faq">Вопросы и ответы</Link></div>
  </section>;
}
