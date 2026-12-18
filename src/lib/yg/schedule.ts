import { BASE, COURSES, ELECTIVES, HOLIDAYS, LMS, PRACTICE, TEAMS, type ClassKind, type CourseKey, type ElectiveKey, type Holiday, type Slot } from "./data";
import { DAYS_FULL, addDays, clock, fmt, pairs, toMin, weekday, ymd } from "./time";

export interface Block {
  /** начало и конец в минутах */
  s: number;
  e: number;
  c: CourseKey;
  sec: string;
  kind: ClassKind;
  room: string;
  /** сколько пар слито в блок */
  n: number;
}

export const slotsFor = (elective: ElectiveKey | null): readonly Slot[] =>
  elective ? [...BASE, ...ELECTIVES[elective]] : BASE;

/**
 * Пары дня по времени. Без split соседние пары одного предмета и секции
 * (перерыв до 15 минут) сливаются в один блок — так в недельной сетке.
 * В режиме «День» каждая пара идёт своей карточкой (split = true).
 */
export function dayBlocks(day: number, list: readonly Slot[], split = false): Block[] {
  const sorted = list
    .filter((x) => x[0] === day)
    .map((x) => ({ s: toMin(x[1]), e: toMin(x[2]), c: x[3], sec: x[4], kind: x[5], room: x[6], n: 1 }))
    .sort((a, b) => a.s - b.s);
  const out: Block[] = [];
  for (const x of sorted) {
    const last = out[out.length - 1];
    if (!split && last && last.c === x.c && last.sec === x.sec && x.s - last.e <= 15) {
      last.e = x.e;
      last.n++;
    } else out.push({ ...x });
  }
  return out;
}

export const pairCount = (bl: Block[]) => bl.reduce((a, b) => a + b.n, 0);

/**
 * Понедельник показываемой недели. В воскресенье показываем уже
 * следующую неделю: прошедшая к этому моменту никому не нужна.
 */
export function weekMonday(now: Date): Date {
  const wd = weekday(now);
  return wd === 6 ? addDays(now, 1) : addDays(now, -wd);
}

export function holidayOn(date: Date): Holiday | null {
  const v = ymd(date);
  return HOLIDAYS.find((h) => v >= h.from && v <= h.to) ?? null;
}

export const kindEn = (k: ClassKind) => (k === PRACTICE ? "Practice" : "Lecture");
export const roomText = (r: string) => (r === TEAMS ? "LIVE · Teams" : r === LMS ? "learn.astanait.edu.kz/" : r.split(" · ")[0]);
export const isTeams = (r: string) => r === TEAMS;
export const isLms = (r: string) => r === LMS;

export interface NowLine {
  kind: "class" | "window" | "before" | "after" | "holiday" | "off";
  k: string;
  t: string;
  m: string;
  /** прогресс текущей пары или окна, 0–100 */
  pct: number | null;
  left: string;
  next: string;
  holiday: Holiday | null;
  /** какую пару открыть по нажатию: [день, начало] */
  target: [number, number] | null;
}

/**
 * Строка «сейчас» над расписанием. today — индекс дня недели (6 = воскресенье),
 * blocksOf — пары дня с учётом праздников (пустой список в праздник);
 * день 7 и дальше — следующая неделя.
 */
export function nowLine(today: number, nowMin: number, blocksOf: (d: number) => Block[], holidayOf: (d: number) => Holiday | null): NowLine {
  const nextDayFirst = () => {
    for (let k = 1; k <= 7; k++) {
      // В воскресенье показана уже следующая неделя; иначе дни за субботой — 7, 8… (следующая неделя).
      const d = today === 6 ? k - 1 : today + k;
      if (d % 7 > 5) continue;
      const bl = blocksOf(d);
      if (bl.length) return { d, b: bl[0] };
    }
    return null;
  };
  const hol = today <= 5 ? holidayOf(today) : null;
  if (hol) return { kind: "holiday", k: "Сегодня", t: hol.name, m: "пар нет", pct: null, left: "", next: "", holiday: hol, target: null };
  const list = today <= 5 ? blocksOf(today) : [];
  const cur = list.find((b) => nowMin >= b.s && nowMin < b.e);
  const nxt = list.find((b) => b.s > nowMin);
  const prev = [...list].reverse().find((b) => b.e <= nowMin);
  const short = (b: Block) => `${COURSES[b.c].short} в ${clock(b.s)}`;
  if (cur) {
    const after = list.find((b) => b.s >= cur.e);
    return { kind: "class", k: "Сейчас", t: COURSES[cur.c].short, m: `до ${clock(cur.e)} · ${roomText(cur.room)}`,
      pct: Math.max(2, Math.round(((nowMin - cur.s) / (cur.e - cur.s)) * 100)), left: `ещё ${fmt(cur.e - nowMin)}`,
      next: after ? short(after) : "", holiday: null, target: [today, cur.s] };
  }
  if (nxt && prev) {
    return { kind: "window", k: "Окно", t: `Свободно до ${clock(nxt.s)}`, m: "",
      pct: Math.max(2, Math.round(((nowMin - prev.e) / (nxt.s - prev.e)) * 100)), left: `ещё ${fmt(nxt.s - nowMin)}`,
      next: short(nxt), holiday: null, target: [today, nxt.s] };
  }
  if (nxt) return { kind: "before", k: "Сегодня", t: `Первая пара в ${clock(nxt.s)}`, m: `через ${fmt(nxt.s - nowMin)}`, pct: null, left: "", next: "", holiday: null, target: [today, nxt.s] };
  const nd = nextDayFirst();
  return { kind: today > 5 ? "off" : "after", k: "Сегодня", t: today > 5 ? "Выходной" : list.length ? "На сегодня всё" : "Пар нет",
    m: nd ? `дальше ${DAYS_FULL[nd.d % 7].toLowerCase()}, ${clock(nd.b.s)}` : "", pct: null, left: "", next: "", holiday: null,
    target: nd ? [nd.d, nd.b.s] : null };
}

/** «2 пары · окна 1 ч» — подпись дня. */
export function daySummary(bl: Block[]): string {
  if (!bl.length) return "пар нет";
  let win = 0;
  bl.forEach((b, i) => { if (i && b.s - bl[i - 1].e >= 30) win += b.s - bl[i - 1].e; });
  return pairs(pairCount(bl)) + (win ? ` · окна ${fmt(win)}` : "");
}
