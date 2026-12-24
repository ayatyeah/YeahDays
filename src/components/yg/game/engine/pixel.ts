/** Пиксельная графика: спрайты строками, палитры, примитивы без сглаживания. */

export type Ctx = CanvasRenderingContext2D;
export type Dir = "down" | "up" | "left" | "right";

export function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/* ── цвет ── */
const hex = (c: string) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Смешать два #rrggbb: k = 0 — первый, 1 — второй. */
export function mix(a: string, b: string, k: number): string {
  const x = hex(a), y = hex(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("");
}
export const lite = (c: string, k = 0.35) => mix(c, "#ffffff", k);
export const dark = (c: string, k = 0.4) => mix(c, "#07070d", k);
export const rgba = (c: string, a: number) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };

/** Повторяемый генератор случайных чисел. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ── примитивы ── */
export function ell(g: Ctx, cx: number, cy: number, rx: number, ry: number, c: string) {
  g.fillStyle = c;
  const y0 = Math.ceil(cy - ry), y1 = Math.floor(cy + ry);
  for (let y = y0; y <= y1; y++) {
    const k = 1 - ((y - cy) / ry) ** 2;
    if (k < 0) continue;
    const w = Math.round(rx * Math.sqrt(k));
    g.fillRect(Math.round(cx) - w, y, w * 2, 1);
  }
}
/** Шар с тенью снизу и бликом сверху. */
export function ball(g: Ctx, x: number, y: number, r: number, c: string, ry = r) {
  ell(g, x, y, r, ry, dark(c, 0.35));
  ell(g, x - r * 0.08, y - ry * 0.12, r * 0.88, ry * 0.86, c);
  ell(g, x - r * 0.3, y - ry * 0.4, r * 0.42, ry * 0.34, lite(c, 0.3));
}
export function box(g: Ctx, x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
/** Блок с фаской: светлый верх, тёмный низ. */
export function slab(g: Ctx, x: number, y: number, w: number, h: number, c: string) {
  box(g, x, y, w, h, c); box(g, x, y, w, 2, lite(c, 0.28)); box(g, x, y + h - 2, w, 2, dark(c, 0.4)); box(g, x + w - 2, y + 1, 2, h - 2, dark(c, 0.22));
}
export function line(g: Ctx, x0: number, y0: number, x1: number, y1: number, c: string, w = 1) {
  g.fillStyle = c;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n - w / 2), Math.round(y0 + (y1 - y0) * i / n - w / 2), w, w);
}
export function tri(g: Ctx, a: [number, number], b: [number, number], c: [number, number], col: string) {
  g.fillStyle = col;
  const p = [a, b, c], ys = p.map((q) => q[1]);
  for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    for (let i = 0; i < 3; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % 3];
      if ((y >= y0 && y < y1) || (y >= y1 && y < y0)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0));
    }
    if (xs.length > 1) { const l = Math.round(Math.min(...xs)), r = Math.round(Math.max(...xs)); g.fillRect(l, y, Math.max(1, r - l), 1); }
  }
}

/* ── спрайты ── */
export type Pal = Record<string, string>;
export interface Sprite { img: HTMLCanvasElement; flash: HTMLCanvasElement; w: number; h: number }

function finish(c: HTMLCanvasElement): Sprite {
  const [f, g] = canvas(c.width, c.height);
  g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height);
  return { img: c, flash: f, w: c.width, h: c.height };
}
export function fromRows(rows: string[], pal: Pal, mirror = false): Sprite {
  const half = rows.map((r) => (mirror ? r + [...r].reverse().join("") : r));
  const w = Math.max(...half.map((r) => r.length));
  const [c, g] = canvas(w, rows.length);
  half.forEach((r, y) => [...r].forEach((ch, x) => { const col = pal[ch]; if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } }));
  return finish(c);
}

const INK = "#12121b";

/* Человек: левая половина (зеркалится) спереди и сзади, полный вид сбоку. */
const FRONT = [
  ".....KKK", "...KKHHH", "..KHHhHH", ".KHHhHHh", ".KHHHHHH", ".KHHSHHS", ".KHSSSSS", "..KSGEGS", "..KSSSSS", "...KsSSm", "....KKss",
  "...KJJTT", "..KJJJTT", "..KJjJJT", "..KJjJJJ", "..KSKJJJ", "...KKPPP",
];
const BACK = [
  ".....KKK", "...KKHHH", "..KHHhHH", ".KHHhHHh", ".KHHHHHH", ".KHhHHHH", ".KHHHHhH", "..KHHHHH", "..KHhHHH", "...KHHHH", "....KKss",
  "...KJAAA", "..KJJAaa", "..KJjAAA", "..KJjAAA", "..KSKAAA", "...KKPPP",
];
const SIDE = [
  ".....KKKKK......", "...KKHHHHHKK....", "..KHHhHHhHHHK...", "..KHhHHHHHhHHK..", "..KHHHHHHHHHHK..", "..KHHHHHSHHSHK..", "..KHHHSSSSSSK...", "..KHHsSSSGEGK...",
  "...KHSSSSSSSK...", "....KsSSSSmK....", ".....KsssKK.....", "....KAJJJTK.....", "...KAAJJJJK.....", "...KaAJjJJK.....", "...KAAJjJJK.....", "....KKJSKJK.....", ".....KPPPPK.....",
];
export interface Look { hair?: string; jacket: string; shirt?: string; pants?: string; pack?: string }
export type Human = Record<Dir, Sprite[]>;
/** Набор кадров: стойка и два шага на каждое направление. */
export function human(l: Look): Human {
  const hair = l.hair ?? "#4a322e", pants = l.pants ?? "#2c3148", pack = l.pack ?? l.jacket;
  const pal: Pal = { K: INK, H: hair, h: lite(hair, 0.18), S: "#f2b48c", s: "#cf8a69", G: "#d7dcee", E: "#1b1a26", m: "#a5483f", J: l.jacket, j: dark(l.jacket, 0.25), T: l.shirt ?? "#23232e", P: pants, A: pack, a: lite(pack, 0.2) };
  const leg = (g: Ctx, x: number, y: number, h: number) => { box(g, x, y, 4, h + 1, INK); box(g, x + 1, y, 2, h - 1, pants); box(g, x + 1, y + h - 1, 2, 1, "#e9e9f2"); };
  const build = (rows: string[], mirror: boolean, flip: boolean, side: boolean) => [0, 1, 2].map((f) => {
    const [c, g] = canvas(16, 21), bob = f ? 0 : 1;
    if (side) {
      const s = f === 1 ? 2 : f === 2 ? -2 : 0;
      leg(g, 5 - s * 0.5, 16 + bob, f === 2 ? 2 : 3); leg(g, 7 + s * 0.8, 16 + bob, f === 1 ? 2 : 3);
    } else { leg(g, 4, 16 + bob, f === 1 ? 2 : 3); leg(g, 8, 16 + bob, f === 2 ? 2 : 3); }
    g.drawImage(fromRows(rows, pal, mirror).img, 0, bob);
    if (!flip) return finish(c);
    const [d, k] = canvas(16, 21); k.translate(16, 0); k.scale(-1, 1); k.drawImage(c, 0, 0);
    return finish(d);
  });
  return { down: build(FRONT, true, false, false), up: build(BACK, true, false, false), right: build(SIDE, false, false, true), left: build(SIDE, false, true, true) };
}
export const LOOKS: Record<string, Look> = {
  hero: { jacket: "#c9ccd6", shirt: "#23232e", pants: "#39415f", pack: "#3a3d4d" },
  mentor: { jacket: "#2e4488", shirt: "#1a1a22", pants: "#22294a" },
  tester: { jacket: "#2a2a35", shirt: "#8b5cf6", pants: "#3a3a4a" },
  dev: { jacket: "#26262f", shirt: "#3f3f4c", pants: "#1f2430" },
  sm: { jacket: "#6d8a6a", shirt: "#e8e8ee", pants: "#3b4152" },
  po: { jacket: "#7fb0ea", shirt: "#f4f4f8", pants: "#39415f" },
  customer: { jacket: "#c9a878", shirt: "#23232e", pants: "#4b4238" },
  sponsor: { jacket: "#26304f", shirt: "#f1f1f6", pants: "#1d2238" },
  finance: { jacket: "#e6e6ec", shirt: "#d0d0da", pants: "#4a4f63" },
};
/** Цвета худи героя из магазина. */
export const HOODIES: { id: string; name: string; jacket: string; price: number }[] = [
  { id: "gray", name: "Серое худи", jacket: "#c9ccd6", price: 0 },
  { id: "acid", name: "Худи «All tests passed»", jacket: "#4ade80", price: 60 },
  { id: "violet", name: "Худи «Works on my machine»", jacket: "#9d7bff", price: 60 },
  { id: "red", name: "Худи «Severity: High»", jacket: "#ff5a5f", price: 90 },
  { id: "gold", name: "Золотое худи CMMI 5", jacket: "#ffc94d", price: 200 },
];

/* Враги: левая половина, зеркалится. */
const FOE_ART: Record<string, string[]> = {
  beetle: ["...K....", "....K.KK", "....KKWE", "..K.KDDD", ".K.KRRRK", "..KKRrRK", ".K.KRRRK", "..KKRrRK", ".K.KRRRK", "..K.KRRK", ".....KKK"],
  moth: ["..KK..K.", ".KRRK.K.", "KRrrRKKD", "KRrWrRDE", "KRrrRKDD", ".KRRK.KD", "..KKRKKD", "...KRRKD", "....KK.K"],
  slime: [".....KKK", "...KKRRR", "..KRRrrr", ".KRrrRRR", ".KRRWWRR", "KRRREERR", "KRRREERR", "KRrRRRRR", "KRRRRRKK", ".KKKKKKK"],
  ghost: ["....KKKK", "..KKRRRR", ".KRRrRRR", ".KRRWWRR", "KRRREERR", "KRRREERR", "KRRRRRRK", "KRrRRRRR", "KRRRRrRR", "KRRRRRRR", "KRKRRKRR", ".K.KK.KK"],
  wasp: [".KK.....", "KWWK.KKK", "KWWWKRRR", ".KWWKRRE", "..KKRRRR", "...KDDDD", "...KRRRR", "...KDDDD", "....KRRR", ".....KKD", ".......K"],
  cube: ["KKKKKKKK", "KRRRRRRR", "KRrrrrrr", "KRrWWrrr", "KRrWErrr", "KRrrrrrr", "KRrKWKWK", "KRrWKWKW", "KRRRRRRR", "KKKKKKKK"],
  splitter: ["...KK...", "....K.KK", "K...KKRR", ".K.KRREW", "..KRRRRR", "K.KRrRRK", ".KKRRRRK", "..KRRrRK", "K.KRRRRK", ".KKRrRRK", "..KRRRRK", "...KRRRK", "....KKKK"],
  turret: [".....KKK", "...KKRRR", "..KRRWWW", ".KRRWWWE", ".KRRWWWE", "..KRRWWW", "...KKRRR", "....KKKK", "...KDDDD", "..KDDdDD", ".KDDDDDD", ".KKKKKKK"],
};
export const FOE_COLOR: Record<string, string> = { beetle: "#ff5a5f", moth: "#b79cff", slime: "#4ade80", ghost: "#9fb4d8", wasp: "#ffc94d", cube: "#6b6f86", splitter: "#ff8a5b", turret: "#38bdf8" };
const foeCache = new Map<string, Sprite>();
export function foeSprite(kind: string): Sprite {
  let s = foeCache.get(kind);
  if (!s) {
    const c = FOE_COLOR[kind];
    s = fromRows(FOE_ART[kind], { K: INK, R: c, r: kind === "cube" ? dark(c, 0.35) : lite(c, 0.35), D: dark(c, 0.5), d: dark(c, 0.2), W: "#ffffff", E: INK }, true);
    foeCache.set(kind, s);
  }
  return s;
}

/* Мелочь */
export const ART: Record<string, [string[], Pal]> = {
  heart: [[".KK.KK.", "KRRKRRK", "KRWRRRK", "KRRRRRK", ".KRRRK.", "..KRK..", "...K..."], { K: INK, R: "#ff5a5f", W: "#ffd0d2" }],
  coin: [["..KKK..", ".KYYYK.", "KYWYYOK", "KYYYYOK", "KYYYYOK", ".KOOOK.", "..KKK.."], { K: INK, Y: "#ffc94d", O: "#c98a1f", W: "#fff3c4" }],
  coffee: [["..w.w...", "...w.w..", "KKKKKK..", "KWWWWKK.", "KWCCWK.K", "KWWWWK.K", "KWWWWKK.", ".KKKK..."], { K: INK, W: "#f1f1f6", C: "#7a4a2b", w: "#9a9aa8" }],
  scroll: [[".KKKKKKKK.", "KWWWWWWWWK", "KyKKKKKKyK", ".KWWWWWWK.", ".KWbbbbWK.", ".KWWWWWWK.", ".KWbbbWWK.", ".KWWWWWWK.", "KWWWWWWWWK", "KyKKKKKKyK", ".KKKKKKKK."], { K: INK, W: "#f4e6c0", y: "#c9a45c", b: "#8a6a3a" }],
  chest: [["..KKKKKKKKKK..", ".KBBBBYYBBBBK.", "KBbbbbYYbbbbBK", "KKKKKKYYKKKKKK", "KBBBBKYYKBBBBK", "KBbbbKKKKbbbBK", "KBBBBBBBBBBBBK", "KKKKKKKKKKKKKK"], { K: INK, B: "#8a5a33", b: "#a9713f", Y: "#ffc94d" }],
  chestOpen: [[".KKKKKKKKKKKK.", "KDDDDDDDDDDDDK", "KDYDDYDDYDDYDK", "KKKKKKKKKKKKKK", "KBBBBKYYKBBBBK", "KBbbbKKKKbbbBK", "KBBBBBBBBBBBBK", "KKKKKKKKKKKKKK"], { K: INK, B: "#8a5a33", b: "#a9713f", Y: "#ffc94d", D: "#2a1a10" }],
};
const artCache = new Map<string, Sprite>();
export function art(name: string): Sprite {
  let s = artCache.get(name);
  if (!s) { s = fromRows(ART[name][0], ART[name][1]); artCache.set(name, s); }
  return s;
}

/** Ступенчатое пятно света: без гладкого градиента, чтобы не спорить с пикселями. */
const lightCache = new Map<string, HTMLCanvasElement>();
export function light(r: number, c: string): HTMLCanvasElement {
  const key = r + c;
  let l = lightCache.get(key);
  if (!l) {
    const [cv, g] = canvas(r * 2, r * 2);
    const steps = 7;
    for (let i = 0; i < steps; i++) ell(g, r, r, r * (1 - i / steps), r * (1 - i / steps), rgba(c, 0.17));
    l = cv; lightCache.set(key, l);
  }
  return l;
}
