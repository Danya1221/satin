export type Configuration = { color: string; memory: string; sim: string };

/** A selected option can be cleared without losing the other choices. */
export function toggleConfiguration(
  current: Configuration,
  key: keyof Configuration,
  value: string,
  positions: Configuration[],
): Configuration {
  const next = { ...current, [key]: current[key] === value ? "" : value };
  if (!next[key]) return next;
  const compatible = positions.some(position =>
    (Object.keys(next) as (keyof Configuration)[]).every(field => !next[field] || position[field] === next[field]),
  );
  if (!compatible) {
    // When the new value rules out an old selection, retain as many compatible
    // dimensions as possible instead of clearing the whole configuration.
    const fields = (["color", "memory", "sim"] as const).filter(field => field !== key && next[field]);
    const candidates = positions.filter(position => position[key] === next[key]);
    const best = candidates.reduce<Configuration | undefined>((winner, candidate) => {
      const score = fields.filter(field => candidate[field] === next[field]).length;
      const previous = winner ? fields.filter(field => winner[field] === next[field]).length : -1;
      return score > previous ? candidate : winner;
    }, undefined);
    for (const field of fields) if (!best || best[field] !== next[field]) next[field] = "";
  }
  return next;
}
