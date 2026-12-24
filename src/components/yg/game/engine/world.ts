/** Подземелье: комнаты из плана главы, двери, тайлы и готовая картинка пола и стен. */
import type { Chapter } from "@/lib/yg/game/sqat";
import { ball, box, canvas, dark, ell, line, lite, mix, rng, rgba, slab, tri, type Ctx } from "./pixel";

export const T = 16, RW = 20, RH = 14;
export type RoomKind = "S" | "L" | "P" | "Q" | "F" | "B" | "V" | "H";
export interface Room { i: number; kind: RoomKind; gx: number; gy: number; cleared: boolean; seen: boolean; ref: number }
export interface Door { a: number; b: number; x: number; y: number; w: number; h: number; vertical: boolean }
export interface Prop { x: number; y: number; w: number; h: number; draw: number; light?: string }
export interface World { rooms: Room[]; doors: Door[]; cols: number; rows: number; solid: Uint8Array; img: HTMLCanvasElement; props: Prop[]; theme: Theme }

const D: Record<string, [number, number]> = { ">": [1, 0], "<": [-1, 0], "^": [0, -1], v: [0, 1] };

/** План «S>L^P» → комнаты с координатами. Боковые комнаты V добавляются в конец. */
export function parsePlan(plan: string, vaults: Chapter["vaults"] = []): { rooms: Room[]; links: [number, number][] } {
  const rooms: Room[] = [], links: [number, number][] = [], count: Record<string, number> = {};
  let x = 0, y = 0;
  for (const ch of plan) {
    if (D[ch]) { x += D[ch][0]; y += D[ch][1]; continue; }
    const i = rooms.length;
    count[ch] = (count[ch] ?? -1) + 1;
    rooms.push({ i, kind: ch as RoomKind, gx: x, gy: y, cleared: false, seen: false, ref: count[ch] });
    if (i) links.push([i - 1, i]);
  }
  for (const [at, dir] of vaults) {
    const i = rooms.length, p = rooms[at];
    rooms.push({ i, kind: "V", gx: p.gx + D[dir][0], gy: p.gy + D[dir][1], cleared: false, seen: false, ref: 0 });
    links.push([at, i]);
  }
  const mx = Math.min(...rooms.map((r) => r.gx)), my = Math.min(...rooms.map((r) => r.gy));
  rooms.forEach((r) => { r.gx -= mx; r.gy -= my; });
  return { rooms, links };
}

export interface Theme { floor: string; alt: string; wall: string; top: string; glow: string; amb: string; pattern: string; props: string[] }
export const THEMES: Record<string, Theme> = {
  campus: { floor: "#3a3f5c", alt: "#424868", wall: "#5a6190", top: "#23263c", glow: "#8fa3ff", amb: "#a6acd6", pattern: "tiles", props: ["plant", "lamp", "server", "desk"] },
  core: { floor: "#262b45", alt: "#2d3352", wall: "#3d4a86", top: "#141729", glow: "#7088ff", amb: "#7f88b8", pattern: "circuit", props: ["server", "lamp", "crystal"] },
  tower: { floor: "#3a2f4f", alt: "#43375b", wall: "#6b5494", top: "#1d162c", glow: "#b79cff", amb: "#8d80ac", pattern: "carpet", props: ["shelf", "candle", "column"] },
  canyon: { floor: "#3c4a44", alt: "#45554e", wall: "#6b8076", top: "#17211e", glow: "#5ee6d0", amb: "#7ea79f", pattern: "rock", props: ["rock", "crystal", "bush"] },
  box: { floor: "#3b3b44", alt: "#2a2a31", wall: "#787885", top: "#101014", glow: "#ffffff", amb: "#8a8a96", pattern: "checker", props: ["blackbox", "whitebox", "lamp"] },
  foundry: { floor: "#40342e", alt: "#4a3c34", wall: "#7d5a42", top: "#1c1310", glow: "#ffb86b", amb: "#a08570", pattern: "plates", props: ["barrel", "furnace", "pipe"] },
  hive: { floor: "#452a3a", alt: "#503144", wall: "#8a4867", top: "#200f19", glow: "#ff7aa8", amb: "#a07488", pattern: "hex", props: ["egg", "goo", "egg"] },
  clock: { floor: "#443a26", alt: "#4e432d", wall: "#8a7440", top: "#1d180d", glow: "#ffd166", amb: "#a59670", pattern: "gears", props: ["gear", "lamp", "column"] },
  library: { floor: "#3f3024", alt: "#48382a", wall: "#5d6e4a", top: "#17150e", glow: "#4ade80", amb: "#87957a", pattern: "planks", props: ["shelf", "shelf", "candle"] },
  war: { floor: "#25394a", alt: "#2b4256", wall: "#3f6d8e", top: "#0e1922", glow: "#38bdf8", amb: "#7698ad", pattern: "grid", props: ["desk", "flag", "server"] },
  metrics: { floor: "#33302f", alt: "#3b3736", wall: "#7a5648", top: "#171211", glow: "#ff8a5b", amb: "#9a877e", pattern: "bars", props: ["screen", "server", "screen"] },
  ice: { floor: "#2f5068", alt: "#365b75", wall: "#6aa6c2", top: "#12232f", glow: "#8be9fd", amb: "#86acc0", pattern: "ice", props: ["icicle", "crystal", "rock"] },
  prod: { floor: "#2b181d", alt: "#341d23", wall: "#7a2a36", top: "#12080b", glow: "#ff5a5f", amb: "#96686f", pattern: "cracks", props: ["server", "fire", "server"] },
};

export function drawProp(g: Ctx, name: string, x: number, y: number, th: Theme, r: () => number) {
  const c = th.glow;
  // тень
  ell(g, x + 8, y + 15, 8, 2.4, "rgba(0,0,0,.35)");
  switch (name) {
    case "server": slab(g, x + 2, y - 10, 12, 25, "#3a3e55"); for (let i = 0; i < 5; i++) { box(g, x + 4, y - 7 + i * 4, 8, 2, "#171926"); box(g, x + 4 + Math.floor(r() * 6), y - 7 + i * 4, 2, 1, r() < 0.5 ? c : "#4ade80"); } break;
    case "lamp": box(g, x + 7, y - 4, 2, 18, "#2a2c3a"); box(g, x + 5, y + 13, 6, 2, "#2a2c3a"); ball(g, x + 8, y - 6, 4, c); break;
    case "candle": slab(g, x + 4, y + 4, 8, 10, "#5a4636"); box(g, x + 7, y - 2, 3, 6, "#f1ead2"); box(g, x + 7, y - 6, 2, 4, "#ffd166"); break;
    case "crystal": tri(g, [x + 8, y - 10], [x + 2, y + 14], [x + 9, y + 14], mix(c, "#1a1a28", 0.25)); tri(g, [x + 8, y - 10], [x + 8, y + 14], [x + 14, y + 14], c); tri(g, [x + 13, y], [x + 11, y + 14], [x + 16, y + 14], lite(c, 0.3)); break;
    case "shelf": slab(g, x, y - 12, 16, 27, "#6b4a31"); for (let k = 0; k < 3; k++) { box(g, x + 2, y - 9 + k * 8, 12, 6, "#2a1c12"); for (let i = 0; i < 5; i++) box(g, x + 2 + i * 2.4, y - 8 + k * 8 + Math.floor(r() * 2), 2, 5, ["#ff8a8d", "#8fa3ff", "#ffd166", "#5ee6d0", "#c9b6ff"][Math.floor(r() * 5)]); } break;
    case "column": slab(g, x + 3, y - 14, 10, 28, mix(th.wall, "#ffffff", 0.15)); slab(g, x + 1, y - 16, 14, 4, th.wall); slab(g, x + 1, y + 11, 14, 4, th.wall); break;
    case "rock": ball(g, x + 8, y + 7, 8, mix(th.wall, "#808890", 0.3), 8); ball(g, x + 4, y + 11, 4, th.wall, 4); break;
    case "bush": case "plant": box(g, x + 4, y + 7, 8, 8, "#8a5a3f"); ball(g, x + 8, y + 1, 7, "#3f9d63", 6); ball(g, x + 4, y - 3, 4, "#4fb876", 4); ball(g, x + 12, y - 2, 4, "#357f51", 4); break;
    case "blackbox": slab(g, x + 1, y - 2, 14, 16, "#1b1b22"); box(g, x + 6, y + 4, 4, 2, "#5a5a68"); break;
    case "whitebox": slab(g, x + 1, y - 2, 14, 16, "#dcdce4"); line(g, x + 4, y + 3, x + 11, y + 3, "#7088ff"); line(g, x + 7, y + 3, x + 7, y + 9, "#7088ff"); break;
    case "barrel": slab(g, x + 2, y - 2, 12, 16, "#9a5a35"); box(g, x + 2, y + 2, 12, 1, "#3a2418"); box(g, x + 2, y + 9, 12, 1, "#3a2418"); break;
    case "furnace": slab(g, x, y - 10, 16, 25, "#4a4048"); box(g, x + 3, y + 2, 10, 9, "#1c0f0a"); box(g, x + 4, y + 5, 8, 6, "#ff8a3d"); box(g, x + 6, y + 4, 3, 5, "#ffd166"); break;
    case "pipe": slab(g, x + 4, y - 12, 8, 27, "#6d727f"); slab(g, x + 2, y - 4, 12, 5, "#8a909e"); slab(g, x + 2, y + 9, 12, 5, "#8a909e"); break;
    case "egg": ball(g, x + 8, y + 5, 7, "#ffb3cd", 9); ell(g, x + 9, y + 7, 3, 4, "#c9507f"); break;
    case "goo": ell(g, x + 8, y + 11, 8, 4, dark(c, 0.3)); ball(g, x + 6, y + 8, 4, c, 4); ball(g, x + 12, y + 10, 3, c, 3); break;
    case "gear": for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; box(g, x + 6 + Math.cos(a) * 8, y + 2 + Math.sin(a) * 8, 4, 4, "#a8812f"); } ball(g, x + 8, y + 4, 7, "#d9a83e"); ell(g, x + 8, y + 4, 3, 3, "#2a2110"); break;
    case "desk": slab(g, x - 1, y + 2, 18, 6, "#7a5a40"); box(g, x, y + 8, 3, 7, "#4d3828"); box(g, x + 13, y + 8, 3, 7, "#4d3828"); slab(g, x + 3, y - 8, 11, 9, "#23263a"); box(g, x + 4, y - 7, 9, 6, dark(c, 0.3)); box(g, x + 5, y - 6, 5, 1, lite(c, 0.4)); box(g, x + 5, y - 4, 3, 1, lite(c, 0.4)); break;
    case "flag": box(g, x + 4, y - 14, 2, 29, "#c9ccd6"); tri(g, [x + 6, y - 13], [x + 16, y - 9], [x + 6, y - 4], c); break;
    case "screen": box(g, x + 7, y + 6, 2, 8, "#2a2c3a"); slab(g, x - 1, y - 10, 18, 16, "#23222a"); box(g, x + 1, y - 8, 14, 11, "#100e10"); for (let i = 0; i < 5; i++) { const h = 2 + Math.floor(r() * 7); box(g, x + 2 + i * 2.6, y + 2 - h, 2, h, i === 4 ? "#4ade80" : c); } break;
    case "icicle": tri(g, [x + 3, y - 8], [x, y + 14], [x + 7, y + 14], "#bfeaf7"); tri(g, [x + 10, y - 14], [x + 6, y + 14], [x + 15, y + 14], "#e6fbff"); line(g, x + 10, y - 8, x + 10, y + 12, "#8fd0e6"); break;
    case "fire": slab(g, x + 2, y + 6, 12, 8, "#4a2a2a"); ball(g, x + 8, y + 2, 5, "#ff5a3d", 7); ell(g, x + 8, y + 4, 3, 4, "#ffd166"); break;
  }
}
const GLOWING = new Set(["lamp", "candle", "crystal", "furnace", "screen", "fire", "server", "goo", "desk"]);

function floorTile(g: Ctx, th: Theme, tx: number, ty: number, r: () => number) {
  const x = tx * T, y = ty * T, a = th.floor, b = th.alt, d = dark(a, 0.28), k = lite(a, 0.1);
  box(g, x, y, T, T, a);
  switch (th.pattern) {
    case "tiles": case "plates":
      box(g, x, y, T, 1, k); box(g, x, y, 1, T, k); box(g, x, y + 15, T, 1, d); box(g, x + 15, y, 1, T, d);
      if ((tx + ty) % 2) box(g, x + 1, y + 1, 14, 14, b);
      if (th.pattern === "plates") for (const [i, j] of [[2, 2], [12, 2], [2, 12], [12, 12]]) box(g, x + i, y + j, 2, 2, d);
      break;
    case "circuit":
      box(g, x, y, T, 1, d); box(g, x, y, 1, T, d);
      if (r() < 0.28) { const c = mix(a, th.glow, 0.3), h = 3 + Math.floor(r() * 10); box(g, x, y + h, 9, 1, c); box(g, x + 9, y + h, 1, 16 - h, c); box(g, x + 8, y + h - 1, 3, 3, mix(a, th.glow, 0.5)); }
      break;
    case "carpet": box(g, x, y + 15, T, 1, d); if ((tx + ty) % 2) box(g, x, y, T, T, b); box(g, x + 7, y + 7, 2, 2, mix(a, th.glow, 0.28)); break;
    case "rock": if (r() < 0.5) box(g, x, y, T, T, b); for (let i = 0; i < 4; i++) box(g, x + r() * 14, y + r() * 14, 2, 1, r() < 0.5 ? d : k); if (r() < 0.06) line(g, x + 2, y + 3, x + 12, y + 13, d); break;
    case "checker": box(g, x, y, T, T, (tx + ty) % 2 ? a : b); box(g, x, y, T, 1, (tx + ty) % 2 ? k : lite(b, 0.07)); break;
    case "hex": { const o = tx % 2 ? 8 : 0; box(g, x, y, T, T, (tx + ty) % 3 ? a : b); line(g, x, y + o, x + 8, y + o + 4, d); line(g, x + 8, y + o + 4, x + 15, y + o, d); box(g, x + 8, y + ((o + 4) % 16), 1, 8, d); break; }
    case "gears": box(g, x, y, T, 1, d); box(g, x, y, 1, T, d); if (r() < 0.08) { ell(g, x + 8, y + 8, 6, 6, d); ell(g, x + 8, y + 8, 4, 4, b); ell(g, x + 8, y + 8, 1.6, 1.6, d); } break;
    case "planks": for (let i = 0; i < 4; i++) { box(g, x, y + i * 4, T, 4, i % 2 ? a : b); box(g, x, y + i * 4 + 3, T, 1, d); } box(g, x + ((ty * 7 + tx * 5) % 14), y + (tx % 4) * 4, 1, 3, d); break;
    case "grid": box(g, x, y, T, 1, mix(a, th.glow, 0.16)); box(g, x, y, 1, T, mix(a, th.glow, 0.16)); if (r() < 0.05) { line(g, x + 4, y + 4, x + 11, y + 11, mix(a, "#ff5a5f", 0.5)); line(g, x + 11, y + 4, x + 4, y + 11, mix(a, "#ff5a5f", 0.5)); } break;
    case "bars": box(g, x, y + 15, T, 1, d); if (r() < 0.12) for (let i = 0; i < 4; i++) { const h = 2 + Math.floor(r() * 9); box(g, x + 2 + i * 3, y + 13 - h, 2, h, mix(a, th.glow, 0.22)); } break;
    case "ice": if ((tx * 3 + ty) % 5 < 2) box(g, x, y, T, T, b); if (r() < 0.3) { line(g, x + 3, y + 10, x + 10, y + 3, k); line(g, x + 6, y + 12, x + 11, y + 7, k); } break;
    case "cracks": if (r() < 0.4) box(g, x, y, T, T, b); if (r() < 0.16) { const c = mix(a, th.glow, 0.45); line(g, x + 2, y + 1, x + 8, y + 7, c); line(g, x + 8, y + 7, x + 6, y + 15, c); } break;
  }
}

function wallTile(g: Ctx, th: Theme, tx: number, ty: number, face: boolean, r: () => number) {
  const x = tx * T, y = ty * T;
  if (!face) { box(g, x, y, T, T, th.top); if (r() < 0.15) box(g, x + r() * 13, y + r() * 13, 2, 2, lite(th.top, 0.06)); return; }
  const w = th.wall;
  box(g, x, y, T, T, w); box(g, x, y, T, 2, lite(w, 0.25)); box(g, x, y + 13, T, 3, dark(w, 0.5));
  for (let j = 0; j < 2; j++) { box(g, x, y + 7 + j * 6, T, 1, dark(w, 0.32)); box(g, x + (j ? 4 : 11), y + 2 + j * 6, 1, 5, dark(w, 0.32)); }
  if (r() < 0.1) { box(g, x + 5, y + 4, 6, 5, dark(w, 0.5)); box(g, x + 6, y + 5, 4, 3, mix(w, th.glow, 0.75)); }
}

export function buildWorld(plan: string, vaults: Chapter["vaults"], themeKey: string, seed: number, free: (r: Room, tx: number, ty: number) => boolean): World {
  const theme = THEMES[themeKey], { rooms, links } = parsePlan(plan, vaults), r = rng(seed);
  const cols = (Math.max(...rooms.map((q) => q.gx)) + 1) * RW, rows = (Math.max(...rooms.map((q) => q.gy)) + 1) * RH;
  const solid = new Uint8Array(cols * rows).fill(1);
  const at = (x: number, y: number) => y * cols + x;
  for (const q of rooms) for (let y = 2; y < RH - 1; y++) for (let x = 1; x < RW - 1; x++) solid[at(q.gx * RW + x, q.gy * RH + y)] = 0;
  const doors: Door[] = [];
  for (const [a, b] of links) {
    const A = rooms[a], B = rooms[b];
    if (A.gy === B.gy) {
      const left = A.gx < B.gx ? A : B, x = left.gx * RW + RW - 1, y = left.gy * RH + 7;
      for (const dx of [0, 1]) for (const dy of [0, 1]) solid[at(x + dx, y + dy)] = 0;
      doors.push({ a, b, x: x * T, y: y * T, w: 2 * T, h: 2 * T, vertical: false });
    } else {
      const up = A.gy < B.gy ? A : B, x = up.gx * RW + 9, y = up.gy * RH + RH - 1;
      for (const dx of [0, 1]) for (const dy of [0, 1, 2]) solid[at(x + dx, y + dy)] = 0;
      doors.push({ a, b, x: x * T, y: y * T, w: 2 * T, h: 3 * T, vertical: true });
    }
  }
  const [img, g] = canvas(cols * T, rows * T);
  box(g, 0, 0, cols * T, rows * T, "#08080d");
  const isRoom = new Set(rooms.map((q) => q.gx + "," + q.gy));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!isRoom.has(Math.floor(x / RW) + "," + Math.floor(y / RH))) continue;
    if (!solid[at(x, y)]) { floorTile(g, theme, x, y, r); continue; }
    const face = y + 1 < rows && !solid[at(x, y + 1)];
    wallTile(g, theme, x, y, face, r);
    if (face) box(g, x * T, (y + 1) * T, T, 4, "rgba(0,0,0,.28)");
  }
  // кромка стен у пола
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!solid[at(x, y)]) continue;
    const c = lite(theme.top, 0.16);
    if (x + 1 < cols && !solid[at(x + 1, y)]) box(g, x * T + 14, y * T, 2, T, c);
    if (x > 0 && !solid[at(x - 1, y)]) box(g, x * T, y * T, 2, T, c);
    if (y > 0 && !solid[at(x, y - 1)]) box(g, x * T, y * T, T, 2, c);
  }
  // предметы вдоль стен
  const props: Prop[] = [];
  for (const q of rooms) {
    const spots: [number, number][] = [[1, 2], [18, 2], [1, 12], [18, 12], [4, 2], [15, 2], [7, 2], [12, 2], [4, 12], [15, 12], [1, 5], [18, 5], [1, 10], [18, 10]];
    for (const [sx, sy] of spots) {
      if (r() > (q.kind === "B" ? 0.35 : 0.62) || !free(q, sx, sy)) continue;
      const tx = q.gx * RW + sx, ty = q.gy * RH + sy, name = theme.props[Math.floor(r() * theme.props.length)];
      drawProp(g, name, tx * T, ty * T, theme, r);
      solid[at(tx, ty)] = 1;
      props.push({ x: tx * T + 8, y: ty * T, w: T, h: T, draw: 0, light: GLOWING.has(name) ? theme.glow : undefined });
    }
  }
  return { rooms, doors, cols, rows, solid, img, props, theme };
}

/** Занавес-дверь: энергетические прутья цвета темы. */
export function drawDoor(g: Ctx, d: Door, ox: number, oy: number, k: number, c: string, t: number) {
  if (k <= 0) return;
  const x = d.x - ox, y = d.y - oy, n = 5;
  if (d.vertical) {
    const h = 14 * k;
    for (let i = 0; i < n; i++) { const px = x + 3 + i * 6; box(g, px, y + 16 - h / 2, 2, h, i % 2 === Math.floor(t * 6) % 2 ? lite(c, 0.5) : c); }
    box(g, x, y + 15, d.w, 2, rgba(c, 0.8));
  } else {
    const w = 14 * k;
    for (let i = 0; i < n; i++) { const py = y + 3 + i * 6; box(g, x + 16 - w / 2, py, w, 2, i % 2 === Math.floor(t * 6) % 2 ? lite(c, 0.5) : c); }
    box(g, x + 15, y, 2, d.h, rgba(c, 0.8));
  }
}
