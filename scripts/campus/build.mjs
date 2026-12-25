// Собрать данные карты главного корпуса из планов Yuujiso/aitumap (MIT).
//
//   git clone --depth 1 https://github.com/Yuujiso/aitumap <папка>
//   CHROME=<путь> node scripts/campus/build.mjs <папка> → src/lib/yg/campus/c1.json
//
// Контур кабинета на планах не замкнут: разрыв — это дверь. Проходы — всё, что
// осталось от пола этажа без кабинетов, шахт, пустот и стен; клетка = 1 единица плана.
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const UI = join(process.argv[2], "src/shared/ui/"), W = 925, H = 397;
const src = (p) => readFileSync(join(UI, p), "utf8")
  .replace(/className=/g, "class=").replace(/<([A-Z]\w+)[^>]*?\/>/g, "").replace(/<\/?MapLayout>/g, "")
  .replace(/<(path|polyline|polygon|line|rect|circle)\b([^>]*?)\/>/g, "<$1$2></$1>");
const jsx = (p) => { const t = src(p); return t.slice(t.indexOf("return (") + 8, t.lastIndexOf(");")); };
const stairs = src("general/map/Stairs.jsx"), openStairs = stairs.slice(stairs.indexOf("const DefaultStairs"), stairs.indexOf("const FillStairs"));

const browser = await chromium.launch({ executablePath: process.env.CHROME }), page = await browser.newPage();
const floors = [];
for (const n of [1, 2, 3]) {
  await page.setContent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 924.69 396.16" width="925" height="396">${jsx("general/map/Wallpaper.jsx")}${jsx(`others/C1_ALL_${n}.jsx`)}${n > 1 ? openStairs.slice(openStairs.indexOf("<g")) : ""}</svg>`);
  floors.push(await page.evaluate(([W, H]) => {
    const svg = document.querySelector("svg"), inv = svg.getScreenCTM().inverse(), r1 = (v) => Math.round(v * 10) / 10;
    const pts = (e) => {
      const m = inv.multiply(e.getScreenCTM()), at = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(m); return [r1(p.x), r1(p.y)]; };
      if (e.points) return [...e.points].map((p) => at(p.x, p.y));
      if (e.tagName === "line") return [at(e.x1.baseVal.value, e.y1.baseVal.value), at(e.x2.baseVal.value, e.y2.baseVal.value)];
      const L = e.getTotalLength(), k = Math.max(2, Math.ceil(L / 3)), out = []; for (let i = 0; i <= k; i++) { const p = e.getPointAtLength((L * i) / k); out.push(at(p.x, p.y)); } return out;
    };
    const of = (sel, tags = "polyline,polygon,rect,line,path") => [...document.querySelectorAll(sel)].flatMap((g) => [...g.querySelectorAll(tags)]).filter((e) => !e.closest(".label"));
    const outline = pts(document.querySelector("path.bg"));
    // Кабинеты: группа с номером; без номера — просто закрытое место.
    const rooms = [], blank = [];
    for (const g of document.querySelectorAll(".map-groups-rooms, .map-groups-rooms-vk")) for (const e of g.querySelectorAll("polyline,polygon,line,rect")) {
      const own = e.closest("g[id]"), id = own && g.contains(own) && own !== g ? own.id : null;
      if (!id) { blank.push(pts(e)); continue; }
      let r = rooms.find((x) => x.id === id); if (!r) rooms.push((r = { id, parts: [] })); r.parts.push(pts(e));
    }
    const area = {}, cls = { tech: ".map-groups-techs", wc: ".map-groups-wcs", hole: ".map-groups-void", shaft: ".map-groups-stairs", exit: ".map-groups-escapes", desk: ".map-groups-coworking-atameken", gym: ".map-groups-gym" };
    for (const k in cls) area[k] = of(cls[k], k === "shaft" ? "polyline,polygon,rect" : undefined).map(pts);
    const walls = of(".map-groups-walls").map(pts);
    // Проходы
    const S = 2, c = new OffscreenCanvas(W * S, H * S), x = c.getContext("2d", { willReadFrequently: true }); x.scale(S, S);
    const trace = (p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); };
    x.fillStyle = "#fff"; trace(outline); x.fill(); x.fillStyle = "#000"; x.strokeStyle = "#000"; x.lineWidth = 1;
    const solid = [...rooms.flatMap((r) => r.parts), ...blank, ...Object.values(area).flat()];
    for (const p of solid) { trace(p); if (p.length > 2) x.fill(); x.stroke(); } for (const p of walls) { trace(p); x.stroke(); }
    const d = x.getImageData(0, 0, W * S, H * S).data, grid = [];
    for (let j = 0; j < H; j++) { let row = ""; for (let i = 0; i < W; i++) { let ok = 1; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = ((j * S + b) * W * S + i * S + a) * 4; if (d[q] < 128 || d[q + 3] < 128) ok = 0; } row += ok; } grid.push(row); }
    return { outline, rooms, blank, area, walls, grid };
  }, [W, H]));
}
await browser.close();

/* ---------- двери, названия, упаковка ---------- */
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const centre = (p) => { let s = 0, x = 0, y = 0; p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % p.length], k = a * d - c * b; s += k; x += (a + c) * k; y += (b + d) * k; }); return Math.abs(s) < 1 ? p[0] : [x / 3 / s, y / 3 / s]; };
const size = (p) => Math.abs(p.reduce((s, [a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return s + a * d - c * b; }, 0) / 2);
const r1 = (p) => p.map((v) => Math.round(v * 10) / 10);
const inside = ([x, y], p) => { let c = false; p.forEach(([a, b], i) => { const [u, v] = p[(i + p.length - 1) % p.length]; if (b > y !== v > y && x < ((u - a) * (y - b)) / (v - b) + a) c = !c; }); return c; };
/** Самая большая связная область — по ней и ходят; острова в шахтах и за стенами отбрасываем. */
function walkable(grid) {
  const g = new Uint8Array(W * H); grid.forEach((row, y) => { for (let x = 0; x < W; x++) g[y * W + x] = +row[x]; });
  let best = [];
  for (let i = 0; i < g.length; i++) { if (g[i] !== 1) continue; const q = [i]; g[i] = 2; for (let k = 0; k < q.length; k++) { const c = q[k], x = c % W; for (const [n, ok] of [[c + 1, x < W - 1], [c - 1, x > 0], [c + W, true], [c - W, true]]) if (ok && g[n] === 1) { g[n] = 2; q.push(n); } } if (q.length > best.length) best = q; }
  const out = new Uint8Array(W * H); for (const i of best) out[i] = 1; return out;
}
const NAMES = { DININGHALL: "Столовая", "C1.2.GARDEROB": "Гардероб" }, SKIP = /UNKNOWN|TIR/;
const out = floors.map((f, k) => {
  const g = walkable(f.grid);
  const near = (p, max) => { let b = null, bd = max; const m = Math.ceil(max); for (let y = Math.floor(p[1]) - m; y <= p[1] + m; y++) for (let x = Math.floor(p[0]) - m; x <= p[0] + m; x++) if (x >= 0 && y >= 0 && x < W && y < H && g[y * W + x]) { const d = D(p, [x + 0.5, y + 0.5]); if (d < bd) { bd = d; b = [x + 0.5, y + 0.5]; } } return b && [b, bd]; };
  const gap = (parts) => {
    const ends = parts.flatMap((p, i) => [[i, p[0]], [i, p[p.length - 1]]]); let best = null;
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
      if (ends[i][0] === ends[j][0] && parts[ends[i][0]].length < 3) continue;
      const w = D(ends[i][1], ends[j][1]), m = [(ends[i][1][0] + ends[j][1][0]) / 2, (ends[i][1][1] + ends[j][1][1]) / 2]; if (w < 1.5 || w > 14) continue;
      const n = near(m, 6.6); if (n && (!best || n[1] + w / 4 < best.s)) best = { s: n[1] + w / 4, at: m };
    }
    return best?.at ?? null;
  };
  const rooms = f.rooms.map((r) => ({ ...r }));
  if (k === 0) { const big = f.blank.filter((p) => size(p) > 2500).sort((a, b) => centre(a)[0] - centre(b)[0]); rooms.push({ id: "LIBRARY", parts: [big[0]] }, { id: "ASSEMBLY", parts: [big[1]] }); }
  if (k === 0) NAMES.LIBRARY = "Библиотека", NAMES.ASSEMBLY = "Актовый зал";
  const used = new Set(rooms.flatMap((r) => r.parts));
  const list = [];
  for (const r of rooms) {
    if (SKIP.test(r.id)) { f.blank.push(...r.parts); continue; }
    const main = r.parts.reduce((a, b) => (size(b) > size(a) ? b : a)), c = centre(main), door = gap(r.parts);
    // Дверь на плане не отмечена — ведём к ближайшему месту коридора у стены кабинета.
    let to = door;
    if (!to) { let bd = 1e9; main.forEach((a, i) => { const b = main[(i + 1) % main.length], L = Math.max(1, Math.round(D(a, b))); for (let q = 0; q <= L; q++) { const p = [a[0] + ((b[0] - a[0]) * q) / L, a[1] + ((b[1] - a[1]) * q) / L], n = near(p, 9); if (n) { const s = n[1] * 3 + D(p, c) * 0.5; if (s < bd) { bd = s; to = p; } } } }); }
    if (!to) { console.error("не дойти:", k + 1, r.id); f.blank.push(...r.parts); continue; }
    list.push({ id: r.id, ...(NAMES[r.id] ? { name: NAMES[r.id] } : {}), at: r1(inside(c, main) ? c : main[0].map((v, i) => (v + main[Math.floor(main.length / 2)][i]) / 2)), door: r1(to), ...(door ? {} : { guess: 1 }), parts: r.parts });
  }
  const runs = []; { let v = 0, n = 0; for (const c of g) { if (c === v) n++; else { runs.push(n); v = c; n = 1; } } runs.push(n); }
  return { rooms: list, blank: f.blank.filter((p) => !used.has(p) || rooms.some((r) => SKIP.test(r.id) && r.parts.includes(p))), ...f.area, walls: f.walls, walk: runs.map((n) => n.toString(36)).join(" ") };
});
writeFileSync(process.argv[3] ?? "src/lib/yg/campus/c1.json", JSON.stringify({ license: "Floor plans: https://github.com/Yuujiso/aitumap — MIT License, Copyright (c) 2023 Yuujiso. Full text: LICENSE.md", w: W, h: H, outline: floors[0].outline, floors: out }));
for (const [i, f] of out.entries()) console.log(i + 1, "кабинетов", f.rooms.length, "без отметки двери:", f.rooms.filter((r) => r.guess).map((r) => r.id).join(" "));
