"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { StoreIcon, type StoreIconName } from "@/components/store-icon";
import { usePageContent } from "@/components/page-content";
import { PurchaseGuideContent, type PurchaseGuideKind, type PurchaseGuideSettings } from "@/components/purchase-guide-content";
import { safeStoreHref } from "@/lib/route-paths";
import type { HomePayload } from "@/app/home-client";
import type { PublicFaqContent } from "@/lib/public-faq-db";

type FaqClientProps = {
  initialFaq?: PublicFaqContent;
  initialPage?: HomePayload;
  guideSettings?: PurchaseGuideSettings;
};

const purchaseGuides: { kind: PurchaseGuideKind; label: string; icon: StoreIconName }[] = [
  { kind: "delivery", label: "Доставка и самовывоз", icon: "truck" },
  { kind: "payment", label: "Оплата", icon: "card" },
  { kind: "returns", label: "Возврат и гарантия", icon: "shield" },
];

export function FaqClient({ initialFaq, initialPage, guideSettings }: FaqClientProps) {
  const content = usePageContent("faq", initialPage);
  const [categories, setCategories] = useState(initialFaq?.categories ?? []);
  const [highlights, setHighlights] = useState(initialFaq?.highlights ?? []);
  const [active, setActive] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(!initialFaq);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [openGuide, setOpenGuide] = useState<PurchaseGuideKind | null>(null);
  const returnsButton = useRef<HTMLButtonElement>(null);

  function showReturns() {
    setOpenGuide("returns");
    returnsButton.current?.focus();
  }

  useEffect(() => {
    if (initialFaq && attempt === 0) return;
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    fetch("/api/faq", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (controller.signal.aborted) return;
        setCategories(data.categories);
        setHighlights(data.highlights);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt, initialFaq]);

  const settings = content.settings("faq-content");
  const header = content.settings("faq-header");
  const topics = settings.layout !== "list" && categories.length > 0;
  const search = query.trim().toLocaleLowerCase("ru");
  const visible = categories
    .filter(category => !topics || !active || active === category.id)
    .map(category => ({
      ...category,
      questions: category.questions.filter(item =>
        (item.question + " " + item.answer).toLocaleLowerCase("ru").includes(search)
      ),
    }))
    .filter(category => category.questions.length > 0);
  const showSupport = header.showSupportButton !== false;
  const showCatalog = header.showCatalogButton !== false;

  return (
    <main className="storefront storefront-page store-faq-studio">
      <div className="storefront-shell">
        <SiteHeader />
        <div className="faq-studio">
          <section className="faq-studio-intro" hidden={!content.visible("faq-header")}>
            <div className="faq-studio-intro-copy">
              <h1>{content.text("faq-header", "title", "Частые вопросы")}</h1>
              <p>{content.text("faq-header", "subtitle", "Всё о выборе техники, покупке и поддержке.")}</p>
            </div>
            {(showSupport || showCatalog) && (
              <div className="faq-studio-actions">
                {showSupport && (
                  <Link className="store-button" href={safeStoreHref(header.supportButtonHref, "/help")}>
                    <StoreIcon name="help" />
                    {content.text("faq-header", "supportButtonText", "Написать в поддержку")}
                  </Link>
                )}
                {showCatalog && (
                  <Link className="faq-studio-catalog" href={safeStoreHref(header.catalogButtonHref, "/catalog")}>
                    {content.text("faq-header", "catalogButtonText", "Открыть каталог")}
                    <StoreIcon name="arrow" />
                  </Link>
                )}
              </div>
            )}
          </section>

          <section className="faq-studio-purchase" aria-label="Условия покупки">
            <div className="faq-studio-guides">
              {purchaseGuides.map(guide => (
                <button key={guide.kind} type="button" ref={guide.kind === "returns" ? returnsButton : undefined}
                  aria-expanded={openGuide === guide.kind} aria-controls={`faq-guide-${guide.kind}`}
                  onClick={() => setOpenGuide(current => current === guide.kind ? null : guide.kind)}>
                  <StoreIcon name={guide.icon} />
                  <span>{guide.label}</span>
                  <StoreIcon name="chevron" />
                </button>
              ))}
            </div>
            {purchaseGuides.map(guide => (
              <article key={guide.kind} id={`faq-guide-${guide.kind}`} className="faq-studio-guide-panel"
                hidden={openGuide !== guide.kind} aria-labelledby={`faq-guide-${guide.kind}-title`}>
                <div className="store-document">
                  <h2 id={`faq-guide-${guide.kind}-title`}>{guide.label}</h2>
                  {openGuide === guide.kind && (guideSettings ? <PurchaseGuideContent kind={guide.kind} legal={guideSettings}
                    renderReturnsLink={label => <button className="faq-studio-guide-link" type="button" onClick={showReturns}>{label}</button>} />
                    : <p>Не удалось загрузить условия. Уточните их в <Link href="/help">поддержке</Link>.</p>)}
                </div>
              </article>
            ))}
          </section>

          <section hidden={!content.visible("faq-content")} aria-label="Вопросы и ответы">
            <div className="faq-studio-layout" data-topics={topics}>
              <label className="faq-studio-search">
                <StoreIcon name="search" />
                <span className="sr-only">Найти ответ</span>
                <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Поиск по вопросам" />
              </label>

              {topics && (
                <div className="faq-studio-topics" role="group" aria-label="Темы вопросов">
                  <h2>Темы вопросов</h2>
                  {[{ id: "", title: "Все вопросы" }, ...categories].map(category => (
                    <button type="button" key={category.id} aria-pressed={active === category.id} onClick={() => setActive(category.id)}>
                      <span>{category.title}</span>
                      <StoreIcon name="chevron" />
                    </button>
                  ))}
                </div>
              )}

              <div className="faq-studio-results">
                {loading ? (
                  <p className="faq-studio-status" role="status">Загружаем ответы…</p>
                ) : failed ? (
                  <p className="faq-studio-status" role="alert">
                    Не удалось загрузить ответы. <button type="button" onClick={() => setAttempt(value => value + 1)}>Повторить</button>
                  </p>
                ) : visible.length > 0 ? visible.map(category => (
                  <section className="faq-studio-category" key={category.id}>
                    <h2>{category.title}</h2>
                    {category.description && <p className="faq-studio-description">{category.description}</p>}
                    <div className="faq-studio-questions">
                      {category.questions.map(item => (
                        <details key={item.id}>
                          <summary><span>{item.question}</span><StoreIcon name="plus" /></summary>
                          <div className="faq-studio-answer">
                            <p>{item.answer}</p>
                            {settings.showImages !== false && item.image && <img src={item.image} alt="" loading="lazy" />}
                          </div>
                        </details>
                      ))}
                    </div>
                  </section>
                )) : (
                  <p className="faq-studio-status" role="status">
                    Подходящих ответов пока нет. <Link href="/help">Задайте вопрос поддержке</Link>.
                  </p>
                )}
              </div>
            </div>

            {settings.showBenefits !== false && highlights.length > 0 && (
              <div className="faq-studio-highlights">
                {highlights.map(item => (
                  <article key={item.id}>
                    {settings.showImages !== false && item.image && <img src={item.image} alt="" loading="lazy" />}
                    <h2>{item.title}</h2>
                    <p>{item.description}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
        <SiteFooter />
      </div>
    </main>
  );
}
