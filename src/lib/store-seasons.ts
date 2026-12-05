export const seasonalModes = [
  { value: "auto", label: "Автоматически по сезону" },
  { value: "off", label: "Выключено" },
  { value: "winter", label: "Зима · снег, ёлочка и гирлянда" },
  { value: "spring", label: "Весна · падающие лепестки" },
  { value: "summer", label: "Лето · пальмы, лежаки и солнечные блики" },
  { value: "autumn", label: "Осень · листопад и дождь" },
] as const;

export type SeasonalMode = (typeof seasonalModes)[number]["value"];
export type StoreSeason = Exclude<SeasonalMode, "auto" | "off">;

export function normalizeSeasonalMode(value: unknown): SeasonalMode {
  return seasonalModes.find(mode => mode.value === value)?.value ?? "auto";
}

const moscowMonth = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Moscow", month: "numeric" });

export function seasonForDate(date: Date): StoreSeason {
  const month = Number(moscowMonth.format(date));
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}
