-- Add references for the exact model and color, retaining all user-uploaded images and price/stock.
BEGIN;
WITH photos (model_slug, color_name, photo) AS (
  VALUES
    ('iphone-15', 'Blue', 'https://savensale.ru/upload/iblock/da2/iphone-15-apple-iphone-15-256gb-blue-12264-1.jpeg'),
    ('iphone-15', 'Green', 'https://static.insales-cdn.com/images/products/1/825/748684089/15_green_1_19_11zon.jpg'),
    ('iphone-15', 'Yellow', 'https://static.insales-cdn.com/images/products/1/820/748790580/iphone-15-finish-select-202309-6-1inch-yellow.jpg'),
    ('iphone-15', 'Pink', 'https://apple11.ru/upload/iblock/8ad/ozb9qlw5uj66lr25q8hz3j2673znzx9u.jpg'),
    ('iphone-15-plus', 'Black', 'https://static.insales-cdn.com/images/products/1/3174/748792934/iphone-15-finish-select-202309-6-7inch-black.jpg'),
    ('iphone-15-plus', 'Blue', 'https://hi-stores.ru/upload/iblock/659/m6tg79audqv6xtp6js52ejrcymgc1fc1.jpg'),
    ('iphone-15-plus', 'Green', 'https://gorbushka-moscow.ru/storage/images/products/mD3jdVUIoF8YOG953ECkB1m7u0RD54bS2FAftU75.webp'),
    ('iphone-15-plus', 'Yellow', 'https://gorbushka-moscow.ru/storage/images/products/VU9IPWiF64xoPKqS07ahT5Irm8ZJBwLKI5S6Wj51.webp'),
    ('iphone-15-plus', 'Pink', 'https://i-vse.ru/wa-data/public/shop/products/25/31/3125/images/22744/22744.970.jpeg'),
    ('iphone-15-pro', 'Black Titanium', 'https://static.insales-cdn.com/images/products/1/2673/748702321/iPhone-15-Pro-Black-Titanium.jpg'),
    ('iphone-15-pro', 'Blue Titanium', 'https://hi-stores.ru/upload/iblock/070/cnzgp0mnj45xpxt116w265jnlqtr76te.jpg'),
    ('iphone-15-pro', 'Natural Titanium', 'https://static.insales-cdn.com/images/products/1/5810/748762802/iphone-15-pro-finish-select-202309-6-1inch-naturaltitanium.jpg'),
    ('iphone-15-pro-max', 'Black Titanium', 'https://kazan.istoreapple.ru/image/cache/catalog/Add/15%20pro%20max/iphone-15-pro-max-black-v-702x702.jpg'),
    ('iphone-15-pro-max', 'White Titanium', 'https://i-ekb.ru/store/wa-data/public/shop/products/89/31/3189/images/27517/27517.970.jpg'),
    ('iphone-15-pro-max', 'Blue Titanium', 'https://main-cdn.sbermegamarket.ru/big1/hlr-system/-64/636/904/311/140/12/100061754319b0.jpg'),
    ('iphone-16', 'Black', 'https://appsin.ru/image/cache/catalog/iphone/i16/iphone-16-black-1-1000x1000.jpg'),
    ('iphone-16', 'Pink', 'https://ekb.hi-stores.ru/upload/iblock/5dd/ks45ayg7y60ix1haoxilaprnrycdevu1.jpg'),
    ('iphone-16', 'Teal', 'https://static.insales-cdn.com/images/products/1/4724/968274548/Apple-iPhone-16-Teal.jpg'),
    ('iphone-16', 'Ultramarine', 'https://g8.ru/wp-content/uploads/2024/09/apple-iphone-16-ultramarine-0-1.jpeg'),
    ('iphone-16-plus', 'Black', 'https://gsmbutik.ru/image/catalog/import_files/2e/2e45b2af704a11ef841d00155db5ff28_3442842b704a11ef841d00155db5ff28.jpg'),
    ('iphone-16-plus', 'Pink', 'https://techmart.ru/image/cache/catalog/Apple/16%20Plus/pink/pink-840x840.jpg'),
    ('iphone-16-plus', 'Teal', 'https://appsin.ru/image/cache/catalog/iphone/i16plus/iphone-16-plus-teal-1-1000x1000.jpg'),
    ('iphone-16-plus', 'Ultramarine', 'https://appsin.ru/image/cache/catalog/iphone/i16plus/iphone-16-plus-ultramarine-1-1000x1000.jpg'),
    ('iphone-16-pro', 'Black Titanium', 'https://static.insales-cdn.com/images/products/1/604/968262236/Apple-iPhone-16-Pro-Black-Titanium.jpg'),
    ('iphone-16-pro', 'Natural Titanium', 'https://inspector-gadgets.ru/thumb/2/Fv0QhFbZCWau-8kM3k2rJQ/750r750/d/iphone-16-pro-finish-select-202409-6-3inch-naturaltitanium_av1.webp'),
    ('iphone-16-pro', 'Desert Titanium', 'https://static.insales-cdn.com/images/products/1/525/1020781069/Apple-iPhone-16-Pro-Desert-Titanium.jpg'),
    ('iphone-16-pro-max', 'Black Titanium', 'https://static.insales-cdn.com/images/products/1/2211/1020766371/Apple-iPhone-16-Pro-Max-Black-Titanium.jpg'),
    ('iphone-16-pro-max', 'Natural Titanium', 'https://ibrat.ru/upload/cssinliner_webp/iblock/d1d/w74kso9jkflzjdys0xc7helrbjr5diy6.webp'),
    ('iphone-16-pro-max', 'Desert Titanium', 'https://ekb.hi-stores.ru/upload/iblock/937/tye8ck6k2q28el29jqzvqwhczgfgh0ds.jpg'),
    ('iphone-16e', 'Black', 'https://appdom.ru/image/cache/catalog/iphone/ip16e/apple-iphone-16e-black-1-1000x1000.jpg'),
    ('iphone-17', 'Black', 'https://twicedevice.ru/image/cache/catalog/product-catalog/iPhone/iphone17/8673-1200x1200.jpg'),
    ('iphone-17', 'White', 'https://samara-apple.ru/upload/iblock/ce7/oxjqi321fef2y537o67mffo8oe7c5gjo.jpg'),
    ('iphone-17', 'Lavender', 'https://static.insales-cdn.com/images/collections/1/1937/95897489/Apple-iPhone-17-Lavender.webp'),
    ('iphone-17', 'Mist Blue', 'https://msk-katalog.ru/image/cache/catalog/%211AR/17iph/333.jpg.webp'),
    ('iphone-17-pro', 'Silver', 'https://cdn.iport.ru/iblock/1d4/1d4528560465c93af164a1d02b9770e1/f37c8925d29b927cc414fae87653c3c5.jpg'),
    ('iphone-17-pro', 'Cosmic Orange', 'https://2cent.ru/storage/photo/resized/xy_866x866/a/00msamo0jqn06th_33cab212.jpg.webp'),
    ('iphone-17-pro-max', 'Cosmic Orange', 'https://istoregadget.ru/wa-data/public/shop/products/80/30/3080/images/17477/17477.750x0.jpg'),
    ('iphone-17e', 'Black', 'https://re-status.ru/image/cache/catalog/iphone/17e/srs6n1sxmqbgudhkyqbdrbi22dsuj11q-1000x1000.jpeg'),
    ('iphone-17e', 'Soft Pink', 'https://i-store.net/_sh/82/8281.jpg'),
    ('iphone-air', 'Space Black', 'https://www.worldshop.eu/medias/img/2217339289611994495_w1260_788549763/appleiphone-air-smartphone-512gb-space-black.webp'),
    ('iphone-air', 'Light Gold', 'https://gsmbutik.ru/image/catalog/import_files/34/34e17dc4946211f0842d00155db5ff28_3ef292ec946211f0842d00155db5ff28.jpg'),
    ('iphone-air', 'Sky Blue', 'https://maxmobiles.ru/images/detailed/142/9_9w2v-2e.jpg'),
    ('iphone-18-pro', 'Black', 'https://assets.odido.nl/648x648/21f041d5de/hc-fg-c_apple_iphone-18-pro_front-back_black_648x648.webp'),
    ('iphone-18-pro', 'Silver', 'https://id-store.ru/upload/iblock/44b/xbmlteb1uv2cdzghwueqp0ysyls81h1g.jpg'),
    ('iphone-18-pro', 'Burgundy', 'https://id-store.ru/upload/iblock/729/1iqlyfn1eqmu3wpzku4z2nvvhf68xq1o.jpg'),
    ('iphone-18-pro-max', 'Black', 'https://www.istore.ua/upload/iblock/313/wzunj3vtktccc9v8i301iv8b1fnxy0qo/iphone_18_pro_max_256gb_black.png'),
    ('iphone-18-pro-max', 'Silver', 'https://media.krefel.be/sys-master/products/9670551142430/2160x2160.51008010_01.webp'),
    ('iphone-18-pro-max', 'Burgundy', 'https://storage.alifshop.tj/media/images/alifshop/65917/iphone-18-pro-max-2-tb-nano-sim-esim-bordovyy-1789216277067-SmA6jjWm.png')
)
UPDATE "ProductVariant" v
SET "images" = ARRAY[photos.photo]::TEXT[], "updatedAt" = CURRENT_TIMESTAMP
FROM photos JOIN "Product" p ON p."slug" = photos.model_slug
WHERE v."productId" = p."id" AND LOWER(TRIM(v."color")) = LOWER(photos.color_name)
  AND COALESCE(cardinality(v."images"), 0) = 0;
COMMIT;
