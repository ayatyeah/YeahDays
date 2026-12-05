/** Время и склонения для нового интерфейса. Минуты считаются от полуночи. */

export const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
export const W7 = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const DAYS_FULL = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
export const MON = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

export const toMin = (s: string) => {
  const [h, m] = s.split(":");
  return +h * 60 + +m;
};
export const pad = (n: number) => String(n).padStart(2, "0");
export const clock = (x: number) => pad(Math.floor(x / 60)) + ":" + pad(x % 60);

export function fmt(x: number): string {
  x = Math.round(x);
  const h = Math.floor(x / 60), mm = x % 60;
  return h ? (mm ? `${h} ч ${mm} мин` : `${h} ч`) : `${mm} мин`;
}

export function fmtLong(x: number): string {
  if (x >= 1440) {
    const d = Math.floor(x / 1440), h = Math.floor((x % 1440) / 60);
    return d + " д" + (h ? ` ${h} ч` : "");
  }
  return fmt(x);
}

/** 1 пара, 2 пары, 5 пар, 11 пар, 21 пара. */
export function plural(n: number, one: string, few: string, many: string): string {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return one;
  if (d >= 2 && d <= 4 && (h < 10 || h >= 20)) return few;
  return many;
}

export const pairs = (n: number) => `${n} ${plural(n, "пара", "пары", "пар")}`;
export const windows = (n: number) => plural(n, "окно", "окна", "окон");
export const materials = (n: number) => `${n} ${plural(n, "материал", "материала", "материалов")}`;

/** 0 = понедельник … 6 = воскресенье */
export const weekday = (d: Date) => (d.getDay() + 6) % 7;
export const ymd = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
