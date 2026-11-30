-- Only replace the unchanged stock banner copy; leave all custom editor content intact.
UPDATE "SiteBanner"
SET "label" = 'QUANTUMM / DIGITAL SHOWROOM',
    "title" = 'Вне привычного.',
    "subtitle" = 'Технологии, которые меняют твой взгляд на повседневность.',
    "buttonText" = 'Открыть шоурум',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "adminTitle" = 'Основной промо-баннер'
  AND "label" = 'QUANTUMM / TECH EDITION'
  AND "title" = 'Твой мир. Новое измерение.'
  AND "subtitle" = 'Технологии для работы, отдыха и жизни. Выбирай то, что двигает тебя вперёд.'
  AND "buttonText" = 'Исследовать каталог' AND "buttonHref" = '/catalog'
  AND "secondaryButtonText" = 'Помощь с выбором' AND "secondaryButtonHref" = '/help'
  AND "imageLight" = '' AND "imageDark" = '' AND "imageMobile" = '';
