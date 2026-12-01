-- Change only the storefront accent in the editable branding record.
-- Logo assets, contact details, catalog/commerce data, and all other settings are retained.
UPDATE "SiteSetting"
SET "value" = jsonb_set("value", '{branding,accentColor}', '"#2576b8"'::jsonb, true),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'site'
  AND jsonb_typeof("value"->'branding') = 'object'
  AND ("value"#>>'{branding,accentColor}') IS DISTINCT FROM '#2576b8';
