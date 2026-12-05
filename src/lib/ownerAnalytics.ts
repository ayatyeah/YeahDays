/**
 * Сводные показатели для вкладки «Аналитика» в /admin.
 *
 * Только счётчики: ни имён, ни содержимого планов, ни личной истории
 * активности. Всё считается из того, что сервис
 * и так хранит для работы: когда создан аккаунт, когда он последний раз
 * синхронизировался, какими разделами пользуется.
 */

/** Календарный день YYYY-MM-DD в часовом поясе zone. */
function localDay(zone: string, now = new Date()) { return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now); }
function plusDays(day: string, n: number) { return new Date(Date.parse(day + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10); }
function dayIndex(start: string, day: string) { return Math.round((Date.parse(day + "T12:00:00Z") - Date.parse(start + "T12:00:00Z")) / 86400000); }

/** Владелец в Алматы — день считаем по его часам, а не по UTC сервера. */
export const OWNER_ZONE = "Asia/Almaty";

/** Сколько событий пришлось на каждый из последних `days` дней (старые слева). */
export function dailyCounts(dates: Date[], days: number, now = new Date()) {
  const today = localDay(OWNER_ZONE, now);
  const buckets = Array.from({ length: days }, (_, i) => ({ day: plusDays(today, i - days + 1), count: 0 }));
  for (const date of dates) {
    const index = days - 1 + dayIndex(today, localDay(OWNER_ZONE, date));
    if (index >= 0 && index < days) buckets[index].count++;
  }
  return buckets;
}
