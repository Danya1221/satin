export const adminTimeZone = "Europe/Moscow";

export function getAdminDayStart(daysAgo = 0, date = new Date()) {
  const localDate = date.toLocaleDateString("sv-SE", { timeZone: adminTimeZone });
  const start = new Date(`${localDate}T00:00:00+03:00`);
  start.setUTCDate(start.getUTCDate() - daysAgo);
  return start;
}
