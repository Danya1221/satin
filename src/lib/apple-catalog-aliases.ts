const appleCatalogAliases = new Map([
  ["ipad-mini-a17-pro", "ipad-mini-a20-pro"],
  ["ipad-pro-13-m5", "ipad-pro-11-m5"],
  ["ipad-pro-13-m4", "ipad-pro-11-m5"],
  ["ipad-pro-11-m4", "ipad-pro-11-m5"],
  ["ipad-air-13-m4", "ipad-air-11-m4"],
  ["ipad-air-13-m3", "ipad-air-11-m4"],
  ["ipad-air-11-m3", "ipad-air-11-m4"],
  ["macbook-pro-16-m5-max-proled", "macbook-pro-14-m5-pro-proled"],
  ["macbook-pro-14-m5-max-proled", "macbook-pro-14-m5-pro-proled"],
  ["macbook-pro-16-m5-max", "macbook-pro-14-m6"],
  ["macbook-pro-14-m5-max", "macbook-pro-14-m6"],
  ["macbook-pro-14-m5-pro", "macbook-pro-14-m6"],
  ["macbook-pro-14-m5", "macbook-pro-14-m6"],
  ["macbook-air-15-m5", "macbook-air-13-m5"],
  ["macbook-air-15-m4", "macbook-air-13-m5"],
  ["macbook-air-13-m4", "macbook-air-13-m5"],
]);

export function appleCatalogAlias(slug: string) {
  return appleCatalogAliases.get(slug);
}
