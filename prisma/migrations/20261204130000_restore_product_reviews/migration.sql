UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{productPage,showProductFaq}', 'true'::jsonb),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND "value" #> '{productPage,showProductFaq}' = 'false'::jsonb;
