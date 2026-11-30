-- Restore the original Quantumm logo and only exact legacy defaults.
-- Never replace customer-authored values or recreate site settings.

BEGIN;

UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{branding,storeName}', to_jsonb('Quantumm'::text), false),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND "value" #>> '{branding,storeName}' = 'Neontech';

UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{branding,logoLight}', to_jsonb('/logo-light.png'::text), false),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND "value" #>> '{branding,logoLight}' = '/logo-light.webp';

UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{branding,logoDark}', to_jsonb('/logo-light.png'::text), false),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND "value" #>> '{branding,logoDark}' = '/logo-dark.webp';

UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{branding,favicon}', to_jsonb('/quantumm-icon-32.png'::text), false),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND "value" #>> '{branding,favicon}' = '/favicon.ico';

UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{branding,favicon}', to_jsonb('/quantumm-icon-32.png'::text), false),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND "value" #>> '{branding,favicon}' = '/neontech-favicon.svg';

UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{branding,accentColor}', to_jsonb('#ffad85'::text), false),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND "value" #>> '{branding,accentColor}' = '#2563eb';

UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{seo,homeTitle}', to_jsonb('Quantumm — магазин техники'::text), false),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND "value" #>> '{seo,homeTitle}' = 'Neontech — магазин техники';

UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{seo,keywords}', to_jsonb('техника, смартфоны, ноутбуки, гаджеты, Quantumm'::text), false),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND "value" #>> '{seo,keywords}' = 'техника, смартфоны, ноутбуки, гаджеты, Neontech';

UPDATE "PageBlock"
SET "settings" = jsonb_set("settings", '{subtitle}', to_jsonb('Почему выбирают Quantumm'::text), false),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "pageKey" = 'home'
  AND "type" = 'benefits'
  AND "settings" #>> '{subtitle}' = 'Почему выбирают Neontech';

COMMIT;
