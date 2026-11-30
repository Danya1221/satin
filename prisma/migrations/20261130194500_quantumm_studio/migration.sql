-- Update the stock homepage copy only; preserve any administrator changes and image uploads.
UPDATE "SiteBanner"
SET "label" = 'Современная электроника',
    "title" = 'Техника. По-твоему.',
    "subtitle" = 'Современная электроника для твоего ритма.',
    "buttonText" = 'Открыть каталог',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "adminTitle" = 'Основной промо-баннер'
  AND "label" = 'QUANTUMM / DIGITAL SHOWROOM'
  AND "title" = 'Вне привычного.'
  AND "subtitle" = 'Технологии, которые меняют твой взгляд на повседневность.'
  AND "buttonText" = 'Открыть шоурум'
  AND COALESCE("imageLight", '') = ''
  AND COALESCE("imageDark", '') = ''
  AND COALESCE("imageMobile", '') = '';
