BEGIN;

UPDATE "ProductVariant" AS variant
SET "status" = 'hidden', "updatedAt" = CURRENT_TIMESTAMP
FROM "Product" AS product
WHERE variant."productId" = product."id"
  AND variant."status" IN ('active', 'out_of_stock')
  AND (
    product."slug" IN ('ipad-air-11-m3', 'ipad-air-13-m3')
    OR (product."slug" = 'ipad-air-11-m4' AND split_part(variant."sim", ' · ', 2) = 'M3')
  );

UPDATE "Product"
SET "status" = 'hidden', "updatedAt" = CURRENT_TIMESTAMP
WHERE "slug" IN ('ipad-air-11-m3', 'ipad-air-13-m3') AND "status" = 'active';

UPDATE "Product" AS product
SET "characteristics" = replace(product."characteristics", 'Apple M3 или M4', 'Apple M4'),
    "descriptionBlocks" = COALESCE((
      SELECT jsonb_agg(block.value ORDER BY block.ordinality)
      FROM jsonb_array_elements(product."descriptionBlocks") WITH ORDINALITY AS block(value, ordinality)
      WHERE COALESCE(block.value->>'id', '') NOT IN ('version-ipad-air-11-m3', 'version-ipad-air-13-m3')
    ), '[]'::jsonb),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE product."slug" = 'ipad-air-11-m4' AND jsonb_typeof(product."descriptionBlocks") = 'array';

COMMIT;
