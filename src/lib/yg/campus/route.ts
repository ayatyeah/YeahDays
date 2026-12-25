/**
 * Путь внутри главного корпуса: где пройти, по какой лестнице подняться и куда
 * повернуть. Планы — Yuujiso/aitumap (MIT), данные собирает scripts/campus/build.mjs.
 */
export type Pt = [number, number];
export interface Room { id: string; name?: string; at: Pt; door: Pt; guess?: 1; parts: Pt[][] }
export interface RawFloor { rooms: Room[]; blank: Pt[][]; tech: Pt[][]; wc: Pt[][]; hole: Pt[][]; shaft: Pt[][]; exit: Pt[][]; desk: Pt[][]; gym: Pt[][]; walls: Pt[][]; walk: string }
export interface RawCampus { w: number; h: number; outline: Pt[]; floors: RawFloor[] }
export interface Campus extends RawCampus { grid: { free: Uint8Array; clear: Uint8Array }[] }

/** Масштаб снят с баскетбольной площадки на плане: 28 × 15 м. */
export const METRE = 0.263;
/** Спокойный шаг по коридору, м/с. */
const PACE = 1.2;
/** Лестницы стоят между блоками на одном месте на всех этажах; точка — вход на лестницу. */
export const STAIRS: Pt[] = [[322.4, 181], [336.7, 278], [602.5, 181], [588, 278]];
/** С лестницы выходят в сторону атриума (вниз по плану). */
const OUT: Pt = [0, 1];
export const LIFTS: Pt[] = [[190, 172], [450, 135], [736, 170]];
/** Наружные двери холла 1 этажа. */
export const ENTRIES: { id: string; name: string; at: Pt }[] = [
  { id: "atrium", name: "Вход через атриум", at: [462, 306] },
  { id: "coworking", name: "Вход через коворкинг", at: [462, 53] },
];

export interface Place { id: string; name: string; floor: number; at: Pt; guess?: boolean; room?: Room }
export interface Leg { floor: number; path: Pt[]; metres: number }
export type Step =
  /** Начало этажа: куда повернуть, выйдя из кабинета или с лестницы (null — прямо или неизвестно). */
  | { kind: "go"; after: "entry" | "room" | "climb"; floor: number; side: "left" | "right" | null; metres: number }
  | { kind: "turn"; floor: number; side: "left" | "right"; metres: number }
  | { kind: "climb"; by: "stairs" | "lift"; from: number; to: number }
  | { kind: "arrive"; side: "left" | "right" | "ahead"; guess: boolean };
export interface Route { legs: Leg[]; steps: Step[]; metres: number; seconds: number; by: "stairs" | "lift" | null }

/** Развернуть пол этажей и посчитать, как далеко каждая клетка от стены (до 9). */
export function openCampus(raw: RawCampus): Campus {
  const { w, h } = raw;
  const grid = raw.floors.map((f) => {
    const free = new Uint8Array(w * h), clear = new Uint8Array(w * h);
    let i = 0, on = 0; for (const n of f.walk.split(" ")) { const k = parseInt(n, 36); if (on) free.fill(1, i, i + k); i += k; on ^= 1; }
    for (let c = 0; c < free.length; c++) clear[c] = free[c] ? 9 : 0;
    const relax = (c: number, d: number) => { if (clear[c] > clear[d] + 1) clear[c] = clear[d] + 1; };
    for (let c = w; c < free.length; c++) { relax(c, c - 1); relax(c, c - w); relax(c, c - w - 1); relax(c, c - w + 1); }
    for (let c = free.length - w - 1; c >= 0; c--) { relax(c, c + 1); relax(c, c + w); relax(c, c + w + 1); relax(c, c + w - 1); }
    return { free, clear };
  });
  return { ...raw, grid };
}

/** «C1.3.370L · Главный», «c1.3.370» и «370» — одно и то же; буква в конце на планах и в расписании расходится. */
const bare = (s: string) => s.split(" · ")[0].trim().toUpperCase().replace(/С/g, "C").split(/\s/)[0].replace(/[A-ZА-Я]+$/, "");
export function findRoom(c: RawCampus, query: string): Place | null {
  const q = bare(query); if (!/^C1\.\d\.\d{3}$/.test(q)) return null;
  for (let f = 0; f < c.floors.length; f++) for (const r of c.floors[f].rooms) if (bare(r.id) === q) return placeOf(r, f + 1);
  return null;
}
export const placeOf = (r: Room, floor: number): Place => ({ id: r.id, name: r.name ?? r.id, floor, at: r.door, guess: !!r.guess, room: r });
export function placeById(c: RawCampus, id: string): Place | null {
  const e = ENTRIES.find((x) => x.id === id); if (e) return { id: e.id, name: e.name, floor: 1, at: e.at };
  for (let f = 0; f < c.floors.length; f++) { const r = c.floors[f].rooms.find((x) => x.id === id); if (r) return placeOf(r, f + 1); }
  return findRoom(c, id);
}
/** Поиск для списка: по номеру без «C1.», по полному номеру и по названию. */
export function searchPlaces(c: RawCampus, query: string, max = 30): Place[] {
  const q = query.trim().toUpperCase().replace(/^С(?=\d)/, "C"); if (!q) return [];
  const hit: [number, Place][] = [];
  c.floors.forEach((f, i) => f.rooms.forEach((r) => {
    const id = r.id.toUpperCase(), short = id.split(".").pop()!, name = (r.name ?? "").toUpperCase();
    const s = id === q || short === q ? 0 : short.startsWith(q) || name.startsWith(q) ? 1 : id.startsWith(q) ? 2 : id.includes(q) || name.includes(q) ? 3 : -1;
    if (s >= 0) hit.push([s, placeOf(r, i + 1)]);
  }));
  return hit.sort((a, b) => a[0] - b[0] || a[1].id.localeCompare(b[1].id)).slice(0, max).map((x) => x[1]);
}

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const long = (p: Pt[]) => p.reduce((s, a, i) => (i ? s + dist(p[i - 1], a) : 0), 0);

function nearest(c: Campus, floor: number, p: Pt): number {
  const { free } = c.grid[floor - 1], x0 = Math.floor(p[0]), y0 = Math.floor(p[1]); let best = -1, bd = Infinity;
  for (let r = 0; r <= 14 && r <= bd + 1; r++) for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) {
    if (Math.max(Math.abs(x - x0), Math.abs(y - y0)) !== r || x < 0 || y < 0 || x >= c.w || y >= c.h || !free[y * c.w + x]) continue;
    const d = dist([x + 0.5, y + 0.5], p); if (d < bd) { bd = d; best = y * c.w + x; }
  }
  return best;
}

/** Дейкстра от точки по всему этажу; у стен идти «дороже», поэтому путь держится середины коридора. */
function field(c: Campus, floor: number, from: number) {
  const { free, clear } = c.grid[floor - 1], w = c.w, cost = new Float32Array(free.length).fill(Infinity), prev = new Int32Array(free.length).fill(-1);
  const heap: number[] = [], key: number[] = [];
  const push = (n: number, k: number) => { let i = heap.length; heap.push(n); key.push(k); while (i) { const p = (i - 1) >> 1; if (key[p] <= k) break; heap[i] = heap[p]; key[i] = key[p]; i = p; } heap[i] = n; key[i] = k; };
  const pop = () => { const n = heap[0], ln = heap.pop()!, lk = key.pop()!; if (heap.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= heap.length) break; if (j + 1 < heap.length && key[j + 1] < key[j]) j++; if (key[j] >= lk) break; heap[i] = heap[j]; key[i] = key[j]; i = j; } heap[i] = ln; key[i] = lk; } return n; };
  const steps: [number, number][] = [[1, 1], [-1, 1], [w, 1], [-w, 1], [w + 1, Math.SQRT2], [w - 1, Math.SQRT2], [-w + 1, Math.SQRT2], [-w - 1, Math.SQRT2]];
  const done = new Uint8Array(free.length); cost[from] = 0; push(from, 0);
  while (heap.length) {
    const n = pop(); if (done[n]) continue; done[n] = 1;
    for (const [d, l] of steps) {
      const m = n + d; if (!free[m] || done[m]) continue;
      if (l > 1 && (!free[n + (d > 0 ? w : -w)] || !free[m - (d > 0 ? w : -w)])) continue; // не срезаем угол сквозь стену
      const k = cost[n] + l * (clear[m] < 5 ? 1 + (5 - clear[m]) * 0.35 : 1); if (k < cost[m]) { cost[m] = k; prev[m] = n; push(m, k); }
    }
  }
  return { cost, prev };
}

/** Спрямить: оставляем только точки, между которыми видно и не нужно жаться к стене. */
function straighten(c: Campus, floor: number, cells: number[]): Pt[] {
  const { clear } = c.grid[floor - 1], w = c.w, P = (n: number): Pt => [(n % w) + 0.5, Math.floor(n / w) + 0.5];
  const seen = (i: number, j: number) => {
    const a = P(cells[i]), b = P(cells[j]), L = Math.ceil(dist(a, b) * 2); let min = 9; for (let k = i; k <= j; k++) min = Math.min(min, clear[cells[k]]);
    const need = Math.max(1, Math.min(4, min));
    for (let k = 0; k <= L; k++) { const x = Math.floor(a[0] + ((b[0] - a[0]) * k) / L), y = Math.floor(a[1] + ((b[1] - a[1]) * k) / L); if (clear[y * w + x] < need) return false; }
    return true;
  };
  const out: Pt[] = [P(cells[0])];
  for (let i = 0; i < cells.length - 1;) { let j = i + 1; for (let s = cells.length - 1 - i; s >= 1; s = s >> 1) while (j + s < cells.length && seen(i, j + s)) j += s; out.push(P(cells[j])); i = j; }
  return out;
}

const turnOf = (a: Pt, b: Pt, d: Pt) => { const u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(d[1] - b[1], d[0] - b[0]); return ((((v - u) * 180) / Math.PI + 540) % 360) - 180; };
/** Вдоль ломаной назад от конца (или вперёд от начала) на s единиц — направление без мелких изломов. */
function along(p: Pt[], s: number): Pt { let left = s; for (let i = 1; i < p.length; i++) { const d = dist(p[i - 1], p[i]); if (d >= left) return [p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * left) / d, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * left) / d]; left -= d; } return p[p.length - 1]; }

/** Повороты: сравниваем направление за 5 м до точки и через 5 м после — плавный изгиб здания поворотом не считается. */
export function turnsOf(path: Pt[]): { at: number; side: "left" | "right" }[] {
  const R = 5 / METRE, out: { at: number; side: "left" | "right"; a: number }[] = []; let s = 0; const total = long(path);
  for (let i = 1; i < path.length - 1; i++) {
    s += dist(path[i - 1], path[i]); if (s < 2 / METRE || total - s < 4 / METRE) continue;
    const a = turnOf(along(path.slice(0, i + 1).reverse(), R), path[i], along(path.slice(i), R)); if (Math.abs(a) < 40) continue;
    const side = a > 0 ? "right" : "left", last = out[out.length - 1]; // ось Y смотрит вниз: плюс — направо
    if (last && s - last.at < R && last.side === side) { if (Math.abs(a) > Math.abs(last.a)) Object.assign(last, { at: s, a }); } else out.push({ at: s, side, a });
  }
  return out;
}

export function findRoute(c: Campus, from: Place, to: Place, how: "any" | "lift" = "any"): Route | null {
  const a = nearest(c, from.floor, from.at), b = nearest(c, to.floor, to.at); if (a < 0 || b < 0) return null;
  const A = field(c, from.floor, a);
  const trail = (f: { prev: Int32Array }, end: number) => { const r = [end]; while (f.prev[r[r.length - 1]] >= 0) r.push(f.prev[r[r.length - 1]]); return r; };
  const leg = (floor: number, cells: number[], head: Pt | null, tail: Pt | null): Leg => { const p = straighten(c, floor, cells); if (head) p.unshift(head); if (tail) p.push(tail); return { floor, path: p, metres: long(p) * METRE }; };
  const head = from.room ? from.at : null, tail = to.room ? to.at : null;
  let legs: Leg[], by: Route["by"] = null;
  if (from.floor === to.floor) { if (A.cost[b] === Infinity) return null; legs = [leg(from.floor, trail(A, b).reverse(), head, tail)]; }
  else {
    const B = field(c, to.floor, b), n = Math.abs(from.floor - to.floor); let best = Infinity, x = -1, y = -1;
    // Этаж пешком — как 20 м коридора; лифт ждут, поэтому без просьбы его выбираем, только если он заметно ближе.
    for (const [kind, list] of [["stairs", how === "lift" ? [] : STAIRS], ["lift", LIFTS]] as const) for (const p of list) {
      const i = nearest(c, from.floor, p), j = nearest(c, to.floor, p); if (i < 0 || j < 0) continue;
      const k = A.cost[i] + B.cost[j] + (kind === "stairs" ? (n * 20) / METRE : 60 / METRE); if (k < best) { best = k; x = i; y = j; by = kind; }
    }
    if (best === Infinity) return null;
    legs = [leg(from.floor, trail(A, x).reverse(), head, null), leg(to.floor, trail(B, y), null, tail)];
  }
  const steps: Step[] = [];
  legs.forEach((l, i) => {
    const t = turnsOf(l.path), at = (k: number) => (k < t.length ? t[k].at * METRE : l.metres);
    const out: Pt | null = i ? (by === "stairs" ? OUT : null) : from.room ? [from.at[0] - from.room.at[0], from.at[1] - from.room.at[1]] : null, p0 = l.path[0];
    const a0 = out ? turnOf([p0[0] - out[0], p0[1] - out[1]], p0, along(l.path, 5 / METRE)) : 0;
    steps.push({ kind: "go", after: i ? "climb" : from.room ? "room" : "entry", floor: l.floor, side: Math.abs(a0) < 40 ? null : a0 > 0 ? "right" : "left", metres: at(0) }); t.forEach((q, k) => steps.push({ kind: "turn", floor: l.floor, side: q.side, metres: at(k + 1) - at(k) }));
    if (i < legs.length - 1) steps.push({ kind: "climb", by: by!, from: l.floor, to: legs[i + 1].floor });
  });
  // С какой стороны дверь: смотрим, куда последний шаг — от коридора к центру кабинета.
  const end = legs[legs.length - 1].path; let side: "left" | "right" | "ahead" = "ahead";
  if (to.room && end.length > 2) { const n = end.length, d = turnOf(along(end.slice(0, n - 1).reverse(), 3 / METRE), end[n - 2], to.room.at); side = Math.abs(d) < 35 ? "ahead" : d > 0 ? "right" : "left"; }
  steps.push({ kind: "arrive", side, guess: !!to.guess });
  const metres = legs.reduce((s, l) => s + l.metres, 0), up = Math.abs(from.floor - to.floor);
  return { legs, steps, metres, by, seconds: metres / PACE + (by === "stairs" ? up * 25 : by === "lift" ? 50 : 0) };
}
