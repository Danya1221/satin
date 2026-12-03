export type Configuration = { color: string; memory: string; sim: string };

/** A selected option can be cleared without losing the other choices. */
export function toggleConfiguration<Key extends string>(
  current: Record<Key, string>,
  key: Key,
  value: string,
  positions: readonly Record<Key, string>[],
): Record<Key, string> {
  const next: Record<Key, string> = { ...current };
  next[key] = current[key] === value ? "" : value;
  if (!next[key]) return next;
  const keys = Object.keys(current) as Key[];
  const compatible = positions.some(position =>
    keys.every(field => !next[field] || position[field] === next[field]),
  );
  if (!compatible) {
    // When the new value rules out an old selection, retain as many compatible
    // dimensions as possible instead of clearing the whole configuration.
    const fields = keys.filter(field => field !== key && next[field]);
    const candidates = positions.filter(position => position[key] === next[key]);
    const best = candidates.reduce<Record<Key, string> | undefined>((winner, candidate) => {
      const score = fields.filter(field => candidate[field] === next[field]).length;
      const previous = winner ? fields.filter(field => winner[field] === next[field]).length : -1;
      return score > previous ? candidate : winner;
    }, undefined);
    for (const field of fields) if (!best || best[field] !== next[field]) next[field] = "";
  }
  return next;
}

export type TabletVersion = { diagonal: string; chip: string; connection: string };
export const emptyTabletVersion: TabletVersion = { diagonal: "", chip: "", connection: "" };

export function parseTabletVersion(value: string): TabletVersion | null {
  const version = { ...emptyTabletVersion };
  for (const part of value.split("·").map(token => token.trim()).filter(Boolean)) {
    if (/^\d+(?:[.,]\d+)?\s*[″“”"]$/.test(part) && !version.diagonal) {
      version.diagonal = part.replace(/\s*[″“”"]$/, "″");
    } else if (/^[AM]\d+(?:\s+(?:Pro|Max|Ultra))?$/i.test(part) && !version.chip) {
      version.chip = part;
    } else if (/^wi[\s\-‐‑–]?fi(?:\s*\+\s*(?:cellular|lte|5g))?$/i.test(part) && !version.connection) {
      version.connection = part.includes("+") ? "Wi-Fi + Cellular" : "Wi-Fi";
    } else {
      return null;
    }
  }
  return version.connection ? version : null;
}

export function storageSizeInGb(label: string) {
  const match = label.trim().match(/^(\d+(?:[.,]\d+)?)\s*(ТБ|TB|ГБ|GB|МБ|MB)$/i);
  if (!match) return Infinity;
  const unit = match[2].toUpperCase();
  return Number(match[1].replace(",", ".")) * (/^(ТБ|TB)$/.test(unit) ? 1024 : /^(МБ|MB)$/.test(unit) ? 1/1024 : 1);
}
