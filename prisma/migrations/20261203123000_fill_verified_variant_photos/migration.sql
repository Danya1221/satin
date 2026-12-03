-- Add verified photos for the precise color and, where available, screen size.
-- Preserve variant photos already uploaded by the shop.
WITH photos (model_slug, color_name, screen_size, photo) AS (
  VALUES
    ('apple-watch-series-12', 'Black', '', 'https://www.apple.com/v/apple-watch-series-12/b/images/overview/product-viewer/product_finishes_aluminum_black__ebajxwacb88y_large_2x.jpg'),
    ('apple-watch-series-12', 'Dark Bronze', '', 'https://www.apple.com/v/apple-watch-series-12/b/images/overview/product-viewer/product_finishes_aluminum_dark_bronze__cn6ty9h5yliu_large_2x.jpg'),
    ('apple-watch-series-12', 'Light Gold', '', 'https://www.apple.com/v/apple-watch-series-12/b/images/overview/product-viewer/product_finishes_aluminum_light_gold__cr815xqxzoia_large_2x.jpg'),
    ('apple-watch-series-12', 'Space Gray', '', 'https://www.apple.com/v/apple-watch-series-12/b/images/overview/product-viewer/product_finishes_aluminum_space_gray__d83ign704owi_large_2x.jpg'),
    ('ipad-air-11-m4', 'Blue', '11', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-air-finish-select-gallery-202405-11inch-blue-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1713820130255'),
    ('ipad-air-11-m4', 'Blue', '13', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-air-finish-select-gallery-202405-13inch-blue-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1713820142680'),
    ('ipad-air-11-m4', 'Purple', '11', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-air-finish-select-gallery-202405-11inch-purple-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1713820129234'),
    ('ipad-air-11-m4', 'Purple', '13', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-air-finish-select-gallery-202405-13inch-purple-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1713820140520'),
    ('ipad-air-11-m4', 'Space Gray', '11', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-air-finish-select-gallery-202405-11inch-space-gray-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1713820129982'),
    ('ipad-air-11-m4', 'Space Gray', '13', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-air-finish-select-gallery-202405-13inch-space-gray-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1713820142340'),
    ('ipad-air-11-m4', 'Starlight', '11', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-air-finish-select-gallery-202405-11inch-starlight-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1713820129979'),
    ('ipad-air-11-m4', 'Starlight', '13', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-air-finish-select-gallery-202405-13inch-starlight-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1713820141470'),
    ('ipad-pro-11-m5', 'Silver', '11', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-pro-finish-select-202405-11inch-silver-glossy-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1758631563688'),
    ('ipad-pro-11-m5', 'Silver', '13', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-pro-finish-select-202405-13inch-silver-glossy-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1758631563922'),
    ('ipad-pro-11-m5', 'Space Black', '11', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-pro-finish-select-202405-11inch-spaceblack-glossy-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1758631565069'),
    ('ipad-pro-11-m5', 'Space Black', '13', 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/ipad-pro-finish-select-202405-13inch-spaceblack-glossy-wifi?wid=1024&hei=576&fmt=jpeg&qlt=90&.v=1758631565582'),
    ('macbook-air-13-m5', 'Midnight', '', 'https://www.apple.com/v/macbook-air/z/images/overview/design/color/design_top_midnight__fvf2p6124tqq_large_2x.jpg'),
    ('macbook-air-13-m5', 'Silver', '', 'https://www.apple.com/v/macbook-air/z/images/overview/design/color/design_top_silver__dcf8hwixw2uu_large_2x.jpg'),
    ('macbook-air-13-m5', 'Sky Blue', '', 'https://www.apple.com/v/macbook-air/z/images/overview/design/color/design_top_skyblue__eepkvlvjzcia_large_2x.jpg'),
    ('macbook-air-13-m5', 'Starlight', '', 'https://www.apple.com/v/macbook-air/z/images/overview/design/color/design_top_starlight__dtojfd6ibywm_large_2x.jpg'),
    ('macbook-neo-a18-pro', 'Blush', '', 'https://www.apple.com/v/macbook-neo/c/images/overview/product-viewer/pv_colors_blush__fji4uke74w2m_large_2x.jpg'),
    ('macbook-neo-a18-pro', 'Citrus', '', 'https://www.apple.com/v/macbook-neo/c/images/overview/product-viewer/pv_colors_citrus__flplef60bpim_large_2x.jpg'),
    ('macbook-neo-a18-pro', 'Indigo', '', 'https://www.apple.com/v/macbook-neo/c/images/overview/product-viewer/pv_colors_indigo__ee1m3vsakryq_large_2x.jpg'),
    ('macbook-neo-a18-pro', 'Silver', '', 'https://www.apple.com/v/macbook-neo/c/images/overview/product-viewer/pv_colors_silver__bhbd7o8mxxzm_large_2x.jpg'),
    ('poco-x8-pro', 'Black', '', 'https://i05.appmifile.com/786_item_de/16/03/2026/eba4d7b68567ebe20debfe928a0fcb59.png'),
    ('poco-x8-pro', 'Mint Green', '', 'https://i05.appmifile.com/346_item_de/16/03/2026/38f71e0a80f42ad64fab5dfe1e1f9084.png'),
    ('poco-x8-pro', 'White', '', 'https://i05.appmifile.com/148_item_de/16/03/2026/9a8130cc4497cf73b623624f65fed48d.png')
)
UPDATE "ProductVariant" AS variant
SET "images" = ARRAY[photos.photo], "updatedAt" = CURRENT_TIMESTAMP
FROM "Product" AS product
JOIN photos ON product."slug" = photos.model_slug
WHERE variant."productId" = product."id"
  AND variant."color" = photos.color_name
  AND (photos.screen_size = '' OR starts_with(variant."sim", photos.screen_size || '″'))
  AND cardinality(variant."images") = 0;
