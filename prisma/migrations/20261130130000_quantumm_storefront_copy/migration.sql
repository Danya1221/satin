-- Update only the unchanged, stock placeholder banner from the initial seed.
UPDATE "SiteBanner"
SET "label" = 'QUANTUMM / Техника',
    "title" = 'Будущее — в твоих руках.',
    "subtitle" = 'Смартфоны, ноутбуки, звук и аксессуары. Найди технику, которая подходит именно тебе.',
    "buttonText" = 'Открыть каталог',
    "secondaryButtonText" = 'Помощь с выбором',
    "secondaryButtonHref" = '/help',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "adminTitle" = 'Основной промо-баннер'
  AND "label" = 'Промо'
  AND "title" = 'Соберите витрину без кода'
  AND "subtitle" = 'Создавайте баннеры в редакторе и подключайте их к модулям главной.'
  AND "buttonText" = 'В каталог →'
  AND "buttonHref" = '/catalog'
  AND "secondaryButtonText" = 'Каталог'
  AND "secondaryButtonHref" = '/catalog'
  AND "imageLight" = '' AND "imageDark" = '' AND "imageMobile" = '';
