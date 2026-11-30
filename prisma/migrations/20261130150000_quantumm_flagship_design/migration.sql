-- Refresh only the exact untouched initial storefront banner and default home order.
BEGIN;
UPDATE "SiteBanner"
SET "label" = 'QUANTUMM / TECH EDITION',
    "title" = 'Твой мир. Новое измерение.',
    "subtitle" = 'Технологии для работы, отдыха и жизни. Выбирай то, что двигает тебя вперёд.',
    "buttonText" = 'Исследовать каталог',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "adminTitle" = 'Основной промо-баннер'
  AND "label" = 'QUANTUMM / Техника'
  AND "title" = 'Будущее — в твоих руках.'
  AND "subtitle" = 'Смартфоны, ноутбуки, звук и аксессуары. Найди технику, которая подходит именно тебе.'
  AND "buttonText" = 'Открыть каталог' AND "buttonHref" = '/catalog'
  AND "secondaryButtonText" = 'Помощь с выбором' AND "secondaryButtonHref" = '/help'
  AND "imageLight" = '' AND "imageDark" = '' AND "imageMobile" = '';

-- Do not reorder custom, disabled, added or deleted home modules.
WITH original_layout AS (
  SELECT count(*) = 6
    AND count(*) FILTER (WHERE "enabled" AND
      (("type" = 'hero' AND "sortOrder" = 10) OR
       ("type" = 'benefits' AND "sortOrder" = 20) OR
       ("type" = 'category-grid' AND "sortOrder" = 30) OR
       ("type" = 'popular-products' AND "sortOrder" = 40) OR
       ("type" = 'new-arrivals' AND "sortOrder" = 50) OR
       ("type" = 'support' AND "sortOrder" = 60))) = 6
    AND count(DISTINCT "type") = 6 AS is_original
  FROM "PageBlock" WHERE "pageKey" = 'home'
)
UPDATE "PageBlock"
SET "sortOrder" = CASE "type" WHEN 'category-grid' THEN 20 WHEN 'popular-products' THEN 30
  WHEN 'new-arrivals' THEN 40 WHEN 'benefits' THEN 50 END,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "pageKey" = 'home' AND "type" IN ('category-grid','popular-products','new-arrivals','benefits')
  AND (SELECT is_original FROM original_layout);
COMMIT;
