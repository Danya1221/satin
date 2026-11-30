-- Populate the reference image only when this seeded color has no photo.
UPDATE "ProductVariant"
SET "images" = ARRAY['https://apple54.ru/uploads/1770746640761-398667560.png']::TEXT[],
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "productId" IN (SELECT "id" FROM "Product" WHERE "slug" = 'iphone-17-pro-max')
  AND LOWER("color") = 'deep blue'
  AND cardinality("images") = 0;
