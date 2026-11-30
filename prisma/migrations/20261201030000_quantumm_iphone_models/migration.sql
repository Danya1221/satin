-- One product per iPhone model. Configurations are positions, not individual cards.
-- Additive, transactional; no changes to existing model records, stock or price.
-- Reference photos are provisional external URLs. Price and inventory require an approved supplier feed.
BEGIN;

-- iPhone 15
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-15', 'iphone-15', 'iPhone 15', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Dynamic Island, основная камера 48 Мп и USB-C. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Dynamic Island, основная камера 48 Мп и USB-C.', 'Экран: 6,1″
Процессор: Apple A16 Bionic
Память: 128 ГБ, 256 ГБ, 512 ГБ
Цвета: Black, Blue, Green, Yellow, Pink
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://api.2droida.ru/storage/products/14e2f2c0e5fcd93bf0f13776c331b406/2336/apple-iphone-15-128gb-black--chernyy--601581.jpg', ARRAY['https://api.2droida.ru/storage/products/14e2f2c0e5fcd93bf0f13776c331b406/2336/apple-iphone-15-128gb-black--chernyy--601581.jpg']::TEXT[], ARRAY['#262629', '#B9D2E5', '#D6E4D1', '#F4E8AA', '#F4C4D1']::TEXT[], 'active'::"EntityStatus", false, false, 2200, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 15', 'apple iphone 15')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (128, '128 ГБ'), (256, '256 ГБ'), (512, '512 ГБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black', 'Black', '#262629', true), ('blue', 'Blue', '#B9D2E5', false), ('green', 'Green', '#D6E4D1', false), ('yellow', 'Yellow', '#F4E8AA', false), ('pink', 'Pink', '#F4C4D1', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 15 Plus
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-15-plus', 'iphone-15-plus', 'iPhone 15 Plus', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Большой дисплей, Dynamic Island и основная камера 48 Мп. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Большой дисплей, Dynamic Island и основная камера 48 Мп.', 'Экран: 6,7″
Процессор: Apple A16 Bionic
Память: 128 ГБ, 256 ГБ, 512 ГБ
Цвета: Black, Blue, Green, Yellow, Pink
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://igenius-store.ru/upload/iblock/f0f/zk6ukrqdtiwoay4lw03q6lm8fciipz8k.jpg', ARRAY['https://igenius-store.ru/upload/iblock/f0f/zk6ukrqdtiwoay4lw03q6lm8fciipz8k.jpg']::TEXT[], ARRAY['#262629', '#B9D2E5', '#D6E4D1', '#F4E8AA', '#F4C4D1']::TEXT[], 'active'::"EntityStatus", false, false, 2199, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 15 plus', 'apple iphone 15 plus')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (128, '128 ГБ'), (256, '256 ГБ'), (512, '512 ГБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black', 'Black', '#262629', false), ('blue', 'Blue', '#B9D2E5', false), ('green', 'Green', '#D6E4D1', false), ('yellow', 'Yellow', '#F4E8AA', false), ('pink', 'Pink', '#F4C4D1', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 15 Pro
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-15-pro', 'iphone-15-pro', 'iPhone 15 Pro', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Титановый корпус, дисплей ProMotion и система профессиональных камер. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Титановый корпус, дисплей ProMotion и система профессиональных камер.', 'Экран: 6,1″
Процессор: Apple A17 Pro
Память: 128 ГБ, 256 ГБ, 512 ГБ, 1 ТБ
Цвета: Black Titanium, White Titanium, Blue Titanium, Natural Titanium
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://static.insales-cdn.com/images/products/1/5559/748762551/iphone-15-pro-finish-select-202309-6-1inch-whitetitanium_AV1_GEO_US.jpg', ARRAY['https://static.insales-cdn.com/images/products/1/5559/748762551/iphone-15-pro-finish-select-202309-6-1inch-whitetitanium_AV1_GEO_US.jpg']::TEXT[], ARRAY['#3C3B39', '#E8E7E1', '#394351', '#AFA99C']::TEXT[], 'active'::"EntityStatus", false, false, 2198, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 15 pro', 'apple iphone 15 pro')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (128, '128 ГБ'), (256, '256 ГБ'), (512, '512 ГБ'), (1024, '1 ТБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black-titanium', 'Black Titanium', '#3C3B39', false), ('white-titanium', 'White Titanium', '#E8E7E1', true), ('blue-titanium', 'Blue Titanium', '#394351', false), ('natural-titanium', 'Natural Titanium', '#AFA99C', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 15 Pro Max
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-15-pro-max', 'iphone-15-pro-max', 'iPhone 15 Pro Max', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Большой дисплей ProMotion, титановый корпус и телеобъектив с 5-кратным оптическим приближением. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Большой дисплей ProMotion, титановый корпус и телеобъектив с 5-кратным оптическим приближением.', 'Экран: 6,7″
Процессор: Apple A17 Pro
Память: 256 ГБ, 512 ГБ, 1 ТБ
Цвета: Black Titanium, White Titanium, Blue Titanium, Natural Titanium
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://eplaneta.rs/media/catalog/product/cache/4bba7dcefa7ca6d07a06e8f0fc78f854/r/e/res_4f32400ed4b4e50c33453c7b2d552785_69218.jpg', ARRAY['https://eplaneta.rs/media/catalog/product/cache/4bba7dcefa7ca6d07a06e8f0fc78f854/r/e/res_4f32400ed4b4e50c33453c7b2d552785_69218.jpg']::TEXT[], ARRAY['#3C3B39', '#E8E7E1', '#394351', '#AFA99C']::TEXT[], 'active'::"EntityStatus", false, false, 2197, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 15 pro max', 'apple iphone 15 pro max')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (256, '256 ГБ'), (512, '512 ГБ'), (1024, '1 ТБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black-titanium', 'Black Titanium', '#3C3B39', false), ('white-titanium', 'White Titanium', '#E8E7E1', false), ('blue-titanium', 'Blue Titanium', '#394351', false), ('natural-titanium', 'Natural Titanium', '#AFA99C', true)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 16
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-16', 'iphone-16', 'iPhone 16', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Чип A18, Camera Control и кнопка действия. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Чип A18, Camera Control и кнопка действия.', 'Экран: 6,1″
Процессор: Apple A18
Память: 128 ГБ, 256 ГБ, 512 ГБ
Цвета: Black, White, Pink, Teal, Ultramarine
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://maxmobiles.ru/images/detailed/143/22_l7sr-25.jpg', ARRAY['https://maxmobiles.ru/images/detailed/143/22_l7sr-25.jpg']::TEXT[], ARRAY['#262629', '#F4F4F0', '#F4C4D1', '#609E9C', '#677BCB']::TEXT[], 'active'::"EntityStatus", false, false, 2196, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 16', 'apple iphone 16')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (128, '128 ГБ'), (256, '256 ГБ'), (512, '512 ГБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black', 'Black', '#262629', false), ('white', 'White', '#F4F4F0', true), ('pink', 'Pink', '#F4C4D1', false), ('teal', 'Teal', '#609E9C', false), ('ultramarine', 'Ultramarine', '#677BCB', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 16 Plus
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-16-plus', 'iphone-16-plus', 'iPhone 16 Plus', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Большой дисплей, чип A18 и Camera Control. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Большой дисплей, чип A18 и Camera Control.', 'Экран: 6,7″
Процессор: Apple A18
Память: 128 ГБ, 256 ГБ, 512 ГБ
Цвета: Black, White, Pink, Teal, Ultramarine
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://cdn.iport.ru/iblock/128/1280d9e60e35c402e37634c15d4db231/df9a3d156d46059fdefda250def9442e.jpg', ARRAY['https://cdn.iport.ru/iblock/128/1280d9e60e35c402e37634c15d4db231/df9a3d156d46059fdefda250def9442e.jpg']::TEXT[], ARRAY['#262629', '#F4F4F0', '#F4C4D1', '#609E9C', '#677BCB']::TEXT[], 'active'::"EntityStatus", false, false, 2195, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 16 plus', 'apple iphone 16 plus')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (128, '128 ГБ'), (256, '256 ГБ'), (512, '512 ГБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black', 'Black', '#262629', false), ('white', 'White', '#F4F4F0', true), ('pink', 'Pink', '#F4C4D1', false), ('teal', 'Teal', '#609E9C', false), ('ultramarine', 'Ultramarine', '#677BCB', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 16 Pro
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-16-pro', 'iphone-16-pro', 'iPhone 16 Pro', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Титановый корпус, ProMotion и профессиональная система камер. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Титановый корпус, ProMotion и профессиональная система камер.', 'Экран: 6,3″
Процессор: Apple A18 Pro
Память: 128 ГБ, 256 ГБ, 512 ГБ, 1 ТБ
Цвета: Black Titanium, White Titanium, Natural Titanium, Desert Titanium
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://avatars.mds.yandex.net/get-mpic/5283489/2a000001929731e3304a22155218e05e3648/orig', ARRAY['https://avatars.mds.yandex.net/get-mpic/5283489/2a000001929731e3304a22155218e05e3648/orig']::TEXT[], ARRAY['#3C3B39', '#E8E7E1', '#AFA99C', '#C4A68E']::TEXT[], 'active'::"EntityStatus", false, false, 2194, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 16 pro', 'apple iphone 16 pro')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (128, '128 ГБ'), (256, '256 ГБ'), (512, '512 ГБ'), (1024, '1 ТБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black-titanium', 'Black Titanium', '#3C3B39', false), ('white-titanium', 'White Titanium', '#E8E7E1', true), ('natural-titanium', 'Natural Titanium', '#AFA99C', false), ('desert-titanium', 'Desert Titanium', '#C4A68E', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 16 Pro Max
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-16-pro-max', 'iphone-16-pro-max', 'iPhone 16 Pro Max', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Большой дисплей ProMotion, чип A18 Pro и профессиональная система камер. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Большой дисплей ProMotion, чип A18 Pro и профессиональная система камер.', 'Экран: 6,9″
Процессор: Apple A18 Pro
Память: 256 ГБ, 512 ГБ, 1 ТБ
Цвета: Black Titanium, White Titanium, Natural Titanium, Desert Titanium
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://igenius-store.ru/upload/iblock/189/glggf4bdbxt0r6ann11cqj2ujpdr4bmz.jpg', ARRAY['https://igenius-store.ru/upload/iblock/189/glggf4bdbxt0r6ann11cqj2ujpdr4bmz.jpg']::TEXT[], ARRAY['#3C3B39', '#E8E7E1', '#AFA99C', '#C4A68E']::TEXT[], 'active'::"EntityStatus", false, false, 2193, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 16 pro max', 'apple iphone 16 pro max')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (256, '256 ГБ'), (512, '512 ГБ'), (1024, '1 ТБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black-titanium', 'Black Titanium', '#3C3B39', false), ('white-titanium', 'White Titanium', '#E8E7E1', true), ('natural-titanium', 'Natural Titanium', '#AFA99C', false), ('desert-titanium', 'Desert Titanium', '#C4A68E', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 16e
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-16e', 'iphone-16e', 'iPhone 16e', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'OLED-дисплей, чип A18 и основная камера 48 Мп. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'OLED-дисплей, чип A18 и основная камера 48 Мп.', 'Экран: 6,1″
Процессор: Apple A18
Память: 128 ГБ, 256 ГБ, 512 ГБ
Цвета: Black, White
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://technoperry.com/upload/iblock/ff0/3fzekk82u7w1w90mcromsavmxdkncbqo.png', ARRAY['https://technoperry.com/upload/iblock/ff0/3fzekk82u7w1w90mcromsavmxdkncbqo.png']::TEXT[], ARRAY['#262629', '#F4F4F0']::TEXT[], 'active'::"EntityStatus", false, false, 2192, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 16e', 'apple iphone 16e')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (128, '128 ГБ'), (256, '256 ГБ'), (512, '512 ГБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black', 'Black', '#262629', false), ('white', 'White', '#F4F4F0', true)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 17
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-17', 'iphone-17', 'iPhone 17', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Дисплей ProMotion и производительный чип A19. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Дисплей ProMotion и производительный чип A19.', 'Экран: 6,3″
Процессор: Apple A19
Память: 256 ГБ, 512 ГБ
Цвета: Black, White, Lavender, Mist Blue, Sage
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://desota.ru/upload/dev2fun.imagecompress/webp/iblock/2f8/jur953k7f1wz4c09y87bg8bqjwmcfeyy.webp', ARRAY['https://desota.ru/upload/dev2fun.imagecompress/webp/iblock/2f8/jur953k7f1wz4c09y87bg8bqjwmcfeyy.webp']::TEXT[], ARRAY['#262629', '#F4F4F0', '#C5C6E4', '#B3D3E5', '#B8C6AF']::TEXT[], 'active'::"EntityStatus", false, false, 2191, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 17', 'apple iphone 17')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (256, '256 ГБ'), (512, '512 ГБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black', 'Black', '#262629', false), ('white', 'White', '#F4F4F0', false), ('lavender', 'Lavender', '#C5C6E4', false), ('mist-blue', 'Mist Blue', '#B3D3E5', false), ('sage', 'Sage', '#B8C6AF', true)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 17 Pro
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-17-pro', 'iphone-17-pro', 'iPhone 17 Pro', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Чип A19 Pro, ProMotion и профессиональная система камер. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Чип A19 Pro, ProMotion и профессиональная система камер.', 'Экран: 6,3″
Процессор: Apple A19 Pro
Память: 256 ГБ, 512 ГБ, 1 ТБ
Цвета: Silver, Deep Blue, Cosmic Orange
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://macapples.ru/assets/images/products/10002/z1y1spjoyt3jd9o-5edce911.jpg', ARRAY['https://macapples.ru/assets/images/products/10002/z1y1spjoyt3jd9o-5edce911.jpg']::TEXT[], ARRAY['#E1E2E3', '#34475D', '#DC6935']::TEXT[], 'active'::"EntityStatus", false, false, 2190, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 17 pro', 'apple iphone 17 pro')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (256, '256 ГБ'), (512, '512 ГБ'), (1024, '1 ТБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('silver', 'Silver', '#E1E2E3', false), ('deep-blue', 'Deep Blue', '#34475D', true), ('cosmic-orange', 'Cosmic Orange', '#DC6935', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 17 Pro Max
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-17-pro-max', 'iphone-17-pro-max', 'iPhone 17 Pro Max', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Большой дисплей ProMotion, чип A19 Pro и профессиональная система камер. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Большой дисплей ProMotion, чип A19 Pro и профессиональная система камер.', 'Экран: 6,9″
Процессор: Apple A19 Pro
Память: 256 ГБ, 512 ГБ, 1 ТБ, 2 ТБ
Цвета: Silver, Deep Blue, Cosmic Orange
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://navitoys.ru/uploads/media/navitoys/56/72/apple_iphone_17_pro_max_silver_1.jpg', ARRAY['https://navitoys.ru/uploads/media/navitoys/56/72/apple_iphone_17_pro_max_silver_1.jpg']::TEXT[], ARRAY['#E1E2E3', '#34475D', '#DC6935']::TEXT[], 'active'::"EntityStatus", false, false, 2189, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 17 pro max', 'apple iphone 17 pro max')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (256, '256 ГБ'), (512, '512 ГБ'), (1024, '1 ТБ'), (2048, '2 ТБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('silver', 'Silver', '#E1E2E3', true), ('deep-blue', 'Deep Blue', '#34475D', false), ('cosmic-orange', 'Cosmic Orange', '#DC6935', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 17e
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-17e', 'iphone-17e', 'iPhone 17e', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Компактный OLED-дисплей и чип A19. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Компактный OLED-дисплей и чип A19.', 'Экран: 6,1″
Процессор: Apple A19
Память: 256 ГБ, 512 ГБ
Цвета: Black, White, Soft Pink
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://cdn.iport.ru/iblock/7f2/7f29e856be1e2086bfc80516e7df9c37/8765f5d33d15ba47ac4d46e47d651186.png', ARRAY['https://cdn.iport.ru/iblock/7f2/7f29e856be1e2086bfc80516e7df9c37/8765f5d33d15ba47ac4d46e47d651186.png']::TEXT[], ARRAY['#262629', '#F4F4F0', '#F0D8DD']::TEXT[], 'active'::"EntityStatus", false, false, 2188, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 17e', 'apple iphone 17e')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (256, '256 ГБ'), (512, '512 ГБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black', 'Black', '#262629', false), ('white', 'White', '#F4F4F0', true), ('soft-pink', 'Soft Pink', '#F0D8DD', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone Air
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-air', 'iphone-air', 'iPhone Air', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Тонкий корпус, большой дисплей и поддержка eSIM. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Тонкий корпус, большой дисплей и поддержка eSIM.', 'Экран: 6,5″
Процессор: Apple A19 Pro
Память: 256 ГБ, 512 ГБ, 1 ТБ
Цвета: Space Black, Cloud White, Light Gold, Sky Blue
SIM: eSIM
Бренд: Apple', 'https://maxmobiles.ru/images/detailed/142/1_m9cd-zt.jpg', ARRAY['https://maxmobiles.ru/images/detailed/142/1_m9cd-zt.jpg']::TEXT[], ARRAY['#252528', '#F0F0EE', '#E8DABB', '#B8D5E4']::TEXT[], 'active'::"EntityStatus", false, false, 2187, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone air', 'apple iphone air')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (256, '256 ГБ'), (512, '512 ГБ'), (1024, '1 ТБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('space-black', 'Space Black', '#252528', false), ('cloud-white', 'Cloud White', '#F0F0EE', true), ('light-gold', 'Light Gold', '#E8DABB', false), ('sky-blue', 'Sky Blue', '#B8D5E4', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('esim', 'eSIM')) AS sim(key, label)
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 18 Pro
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-18-pro', 'iphone-18-pro', 'iPhone 18 Pro', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Чип A20 Pro, дисплей ProMotion и профессиональная система камер. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Чип A20 Pro, дисплей ProMotion и профессиональная система камер.', 'Экран: 6,3″
Процессор: Apple A20 Pro
Память: 256 ГБ, 512 ГБ, 1 ТБ, 2 ТБ
Цвета: Black, Silver, Glacier, Burgundy
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://iron-apple.ru/assets/ishop/iPhone/iPhone%2018/Pro/Glacier/iPhone%2018%20Pro%20-%20Glacier-full.webp', ARRAY['https://iron-apple.ru/assets/ishop/iPhone/iPhone%2018/Pro/Glacier/iPhone%2018%20Pro%20-%20Glacier-full.webp']::TEXT[], ARRAY['#262629', '#E1E2E3', '#B9D7E1', '#692B3A']::TEXT[], 'active'::"EntityStatus", true, false, 2186, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 18 pro', 'apple iphone 18 pro')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (256, '256 ГБ'), (512, '512 ГБ'), (1024, '1 ТБ'), (2048, '2 ТБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black', 'Black', '#262629', false), ('silver', 'Silver', '#E1E2E3', false), ('glacier', 'Glacier', '#B9D7E1', true), ('burgundy', 'Burgundy', '#692B3A', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
  WHERE memory.gb <> 2048 OR sim.key = 'esim'
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

-- iPhone 18 Pro Max
WITH inserted AS (
  INSERT INTO "Product" ("id", "slug", "name", "brand", "categoryId", "categorySlug", "description", "shortDescription", "characteristics", "image", "images", "colors", "status", "isNew", "isPopular", "sortOrder", "updatedAt")
  SELECT 'q-model-iphone-18-pro-max', 'iphone-18-pro-max', 'iPhone 18 Pro Max', 'Apple', (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1), COALESCE((SELECT "slug" FROM "Category" WHERE "id" = (SELECT "id" FROM "Category" WHERE "slug" = 'smartphones' OR LOWER("name") = 'смартфоны' ORDER BY CASE WHEN "slug" = 'smartphones' THEN 0 ELSE 1 END LIMIT 1)), 'smartphones'), 'Большой дисплей ProMotion, чип A20 Pro и профессиональная система камер. Выберите объём памяти, цвет и тип SIM. Изображение модели для справки: цвет на фото может отличаться. Стоимость и наличие выбранной конфигурации уточняются.', 'Большой дисплей ProMotion, чип A20 Pro и профессиональная система камер.', 'Экран: 6,9″
Процессор: Apple A20 Pro
Память: 256 ГБ, 512 ГБ, 1 ТБ, 2 ТБ
Цвета: Black, Silver, Glacier, Burgundy
SIM: SIM + eSIM или eSIM (зависит от региона поставки)
Бренд: Apple', 'https://cdn.iport.ru/iblock/709/70926b87de97fccfa18e95f7a7fed983/b82667e0b544c1b03a2841d2e644bf5c.png', ARRAY['https://cdn.iport.ru/iblock/709/70926b87de97fccfa18e95f7a7fed983/b82667e0b544c1b03a2841d2e644bf5c.png']::TEXT[], ARRAY['#262629', '#E1E2E3', '#B9D7E1', '#692B3A']::TEXT[], 'active'::"EntityStatus", true, false, 2185, CURRENT_TIMESTAMP
  WHERE NOT EXISTS (
    SELECT 1 FROM "Product" existing
    WHERE LOWER(TRIM(existing."name")) IN ('iphone 18 pro max', 'apple iphone 18 pro max')
  )
  ON CONFLICT DO NOTHING
  RETURNING "id", "slug", "name", "image"
), options AS (
  SELECT inserted.*, memory.label AS memory, color.label AS color, color.hex, sim.label AS sim,
    inserted."slug" || '-' || memory.gb::text || '-' || color.key || '-' || sim.key AS variant_slug,
    CASE WHEN color.has_photo THEN ARRAY[inserted."image"]::TEXT[] ELSE ARRAY[]::TEXT[] END AS photos
  FROM inserted
  CROSS JOIN (VALUES (256, '256 ГБ'), (512, '512 ГБ'), (1024, '1 ТБ'), (2048, '2 ТБ')) AS memory(gb, label)
  CROSS JOIN (VALUES ('black', 'Black', '#262629', false), ('silver', 'Silver', '#E1E2E3', false), ('glacier', 'Glacier', '#B9D7E1', true), ('burgundy', 'Burgundy', '#692B3A', false)) AS color(key, label, hex, has_photo)
  CROSS JOIN (VALUES ('sim-esim', 'SIM + eSIM'), ('esim', 'eSIM')) AS sim(key, label)
  WHERE memory.gb <> 2048 OR sim.key = 'esim'
)
INSERT INTO "ProductVariant" ("id", "productId", "sku", "slug", "title", "memory", "color", "colorHex", "sim", "images", "price", "stock", "status", "updatedAt")
SELECT 'q-var-' || variant_slug, "id", 'Q-' || UPPER(variant_slug), variant_slug,
  "name" || ' ' || memory || ' ' || color || ' (' || sim || ')', memory, color, hex, sim, photos, 0, 0, 'out_of_stock'::"EntityStatus", CURRENT_TIMESTAMP
FROM options
ON CONFLICT DO NOTHING;

COMMIT;
