-- Move benefits up in the studio home layout and preserve custom block ordering.
WITH studio_layout AS (
  SELECT COUNT(*) = 6
    AND COUNT(DISTINCT "type") = 6
    AND COUNT(*) FILTER (
      WHERE ("type", "sortOrder") IN (
        ('hero', 10),
        ('category-grid', 20),
        ('popular-products', 30),
        ('new-arrivals', 40),
        ('benefits', 50),
        ('support', 60)
      )
    ) = 6 AS matches
  FROM "PageBlock"
  WHERE "pageKey" = 'home'
)
UPDATE "PageBlock"
SET "sortOrder" = 25,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "pageKey" = 'home'
  AND "type" = 'benefits'
  AND (SELECT matches FROM studio_layout);
