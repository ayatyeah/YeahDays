/** Боссы: рисунок каждого и общий набор атак-сценариев (генераторы, yield = пауза в секундах). */
import type { AttackName } from "@/lib/yg/game/sqat";
import { ball, box, dark, ell, line, lite, mix, rgba, slab, tri, type Ctx } from "./pixel";

export const BW = 124, BH = 112, CX = 62, CY = 60;
export interface BossLook { t: number; stun: boolean; phase: number; lx: number; ly: number; color: string }

function eye(g: Ctx, x: number, y: number, r: number, b: BossLook, iris = "#ff5a5f") {
  if (b.stun) { line(g, x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6, "#12121b", 2); line(g, x + r * 0.6, y - r * 0.6, x - r * 0.6, y + r * 0.6, "#12121b", 2); return; }
  ell(g, x, y, r, r, "#ffffff"); ell(g, x + b.lx * r * 0.4, y + b.ly * r * 0.4, r * 0.58, r * 0.58, iris); ell(g, x + b.lx * r * 0.5, y + b.ly * r * 0.5, r * 0.28, r * 0.3, "#12121b");
}
const teeth = (g: Ctx, x: number, y: number, w: number, n: number, h: number) => { for (let i = 0; i < n; i++) tri(g, [x + i * w / n, y], [x + (i + 1) * w / n, y], [x + (i + 0.5) * w / n, y + h], "#f4f4fa"); };

export const DRAW: Record<string, (g: Ctx, b: BossLook) => void> = {
  overflow(g, b) {
    const { t } = b, f = Math.sin(t * 26) * 3;
    tri(g, [CX - 13, 86], [CX + 13, 86], [CX, 104 + f], "#ff8a3d"); tri(g, [CX - 7, 86], [CX + 7, 86], [CX, 97 - f], "#ffe08a");
    const a = Math.sin(t * 2.4) * 5;
    ball(g, CX - 34, 62 + a, 11, "#8b93ad"); ball(g, CX + 34, 62 - a, 11, "#8b93ad"); slab(g, CX - 28, 54 + a / 2, 10, 8, "#5c6380"); slab(g, CX + 18, 54 - a / 2, 10, 8, "#5c6380");
    tri(g, [CX - 20, 70], [CX - 34, 92], [CX - 18, 88], "#ff5a5f"); tri(g, [CX + 20, 70], [CX + 34, 92], [CX + 18, 88], "#c93f4c");
    slab(g, CX - 19, 34, 38, 54, "#e4e7f2"); box(g, CX + 9, 36, 8, 50, "#bcc2d8");
    tri(g, [CX, 6], [CX - 19, 35], [CX + 19, 35], "#ff5a5f"); tri(g, [CX, 6], [CX + 3, 35], [CX + 19, 35], "#c93f4c");
    eye(g, CX - 9, 47, 6, b); eye(g, CX + 9, 47, 6, b);
    box(g, CX - 11, 57, 22, 7, "#12121b"); teeth(g, CX - 11, 57, 22, 5, 4);
    box(g, CX - 14, 69, 28, 11, "#12121b"); for (let i = 0; i < 6; i++) box(g, CX - 12 + i * 4, 71 + ((i * 3 + Math.floor(t * 9)) % 5), 2, 3, i > 3 ? "#ff5a5f" : "#4ade80");
  },
  chaos(g, b) {
    const { t } = b;
    for (let i = 0; i < 7; i++) { const a = t * 1.7 + i * 0.9, r = 38 + Math.sin(t * 3 + i * 2) * 8; slab(g, CX + Math.cos(a) * r - 4, 54 + Math.sin(a) * r * 0.62 - 5, 8, 10, i % 2 ? "#f4e6c0" : "#dcdce8"); }
    for (let i = 0; i < 9; i++) ell(g, CX + Math.sin(t * 5 + i * 0.8) * (9 - i), 94 - i * 5, 5 + i * 2.2, 3.4, i % 2 ? "#5a3f8f" : "#7a58bd");
    ball(g, CX, 44, 20, "#8f6bd6", 19); ell(g, CX, 48, 13, 12, "#1a1228");
    eye(g, CX - 7 + Math.sin(t * 7), 45, 5, b, "#ffc94d"); eye(g, CX + 7, 47 + Math.cos(t * 6), 7, b, "#5ee6d0");
    line(g, CX - 7, 56, CX - 2, 54, "#ff7aa8", 2); line(g, CX - 2, 54, CX + 2, 58, "#ff7aa8", 2); line(g, CX + 2, 58, CX + 8, 55, "#ff7aa8", 2);
    for (let i = 0; i < 5; i++) { const h = 8 + Math.sin(t * 9 + i) * 3; tri(g, [CX - 17 + i * 7, 29], [CX - 10 + i * 7, 29], [CX - 13 + i * 7 + Math.sin(t * 4 + i) * 2, 28 - h], ["#ff5a5f", "#ffc94d", "#4ade80", "#38bdf8", "#ff7aa8"][i]); }
  },
  hydra(g, b) {
    const { t } = b, C = ["#5ee6d0", "#4ade80", "#38bdf8", "#b79cff"];
    ball(g, CX, 90, 27, "#2f8f7e", 15); for (let i = 0; i < 5; i++) ell(g, CX - 16 + i * 8, 95, 3, 2, "#9ff0e2");
    [[-42, 44], [-16, 24], [16, 24], [42, 44]].forEach(([hx, hy], i) => {
      const sx = Math.sin(t * 1.8 + i * 1.6) * 5, sy = Math.cos(t * 2.1 + i) * 4, x = CX + hx + sx, y = hy + sy, c = C[i];
      for (let k = 0; k <= 9; k++) { const q = k / 9, nx = CX + hx * 0.35 * q + (x - CX - hx * 0.35) * q * q + Math.sin(t * 2 + q * 4 + i) * 2, ny = 84 + (y - 84) * q; ball(g, nx, ny, 6.5 - q * 1.5, dark(c, 0.25)); }
      ball(g, x, y, 11, c, 9); ell(g, x + b.lx * 4, y + 5 + b.ly * 2, 7, 4, lite(c, 0.25)); teeth(g, x - 6 + b.lx * 4, y + 6, 12, 4, 4);
      eye(g, x - 4, y - 3, 3.4, b); eye(g, x + 5, y - 3, 3.4, b); tri(g, [x - 8, y - 6], [x - 4, y - 8], [x - 9, y - 14], dark(c, 0.3)); tri(g, [x + 8, y - 6], [x + 4, y - 8], [x + 9, y - 14], dark(c, 0.3));
    });
  },
  blackbox(g, b) {
    const { t } = b, y = 60 + Math.sin(t * 1.6) * 3, o = b.stun ? 15 : 0;
    ell(g, CX, 105, 30, 4, "rgba(0,0,0,.4)");
    if (o) { slab(g, CX - 26, y - 26, 52, 52, "#f1f1f7"); line(g, CX - 14, y - 12, CX + 12, y - 12, "#7088ff", 2); line(g, CX - 8, y - 4, CX + 4, y - 4, "#ff5a5f", 2); line(g, CX - 8, y + 4, CX + 10, y + 4, "#4ade80", 2); line(g, CX - 14, y + 12, CX - 4, y + 12, "#7088ff", 2); }
    slab(g, CX - 28 - o, y - 28, o ? 14 : 56, 56, "#1c1c25"); if (o) slab(g, CX + 14 + o, y - 28, 14, 56, "#1c1c25");
    if (!o) {
      box(g, CX - 24, y - 24, 48, 48, "#25252f"); for (let i = 0; i < 4; i++) box(g, CX - 28 + (i % 2) * 50, y - 28 + (i >> 1) * 50, 6, 6, "#ededf4");
      eye(g, CX, y - 3, 13, b, "#7088ff"); box(g, CX - 14, y + 14, 28, 5, "#0a0a10"); for (let i = 0; i < 7; i++) if ((i + Math.floor(t * 5)) % 3) box(g, CX - 13 + i * 4, y + 15, 2, 3, "#ededf4");
    }
    for (let i = 0; i < 4; i++) { const a = t * 1.4 + i * Math.PI / 2; slab(g, CX + Math.cos(a) * 45 - 4, y + Math.sin(a) * 30 - 4, 8, 8, i % 2 ? "#ededf4" : "#1c1c25"); }
  },
  smoke(g, b) {
    const { t } = b;
    for (let i = 0; i < 9; i++) { const q = (t * 0.5 + i / 9) % 1; ell(g, CX + Math.sin(i * 2.4 + t) * (8 + q * 22), 34 - q * 30, 6 + q * 9, 5 + q * 7, rgba("#8d8a94", 0.7 * (1 - q))); }
    const a = Math.sin(t * 2) * 4;
    slab(g, CX - 46, 52 + a, 15, 28, "#6b5648"); slab(g, CX + 31, 52 - a, 15, 28, "#6b5648"); ball(g, CX - 39, 84 + a, 10, "#8a6d5a"); ball(g, CX + 39, 84 - a, 10, "#8a6d5a");
    slab(g, CX - 17, 86, 12, 15, "#4e4038"); slab(g, CX + 5, 86, 12, 15, "#4e4038");
    slab(g, CX - 29, 36, 58, 52, "#7d6352"); slab(g, CX - 20, 22, 11, 16, "#5b4a40"); slab(g, CX + 9, 18, 11, 20, "#5b4a40");
    box(g, CX - 21, 66, 42, 15, "#1c0f0a"); for (let i = 0; i < 7; i++) { const h = 5 + Math.abs(Math.sin(t * 8 + i * 1.7)) * 8; box(g, CX - 20 + i * 6, 81 - h, 4, h, i % 2 ? "#ff8a3d" : "#ffd166"); } for (let i = 0; i < 6; i++) box(g, CX - 18 + i * 7, 66, 2, 15, "#4e4038");
    eye(g, CX - 11, 51, 7, b, "#ff8a3d"); eye(g, CX + 11, 51, 7, b, "#ff8a3d"); line(g, CX - 20, 41, CX - 5, 46, "#2a1c14", 3); line(g, CX + 20, 41, CX + 5, 46, "#2a1c14", 3);
  },
  queen(g, b) {
    const { t } = b, w = Math.sin(t * 24) * 6;
    ell(g, CX - 32, 48 + w / 2, 21, 11 + w * 0.3, rgba("#ffd6e6", 0.65)); ell(g, CX + 32, 48 - w / 2, 21, 11 - w * 0.3, rgba("#ffd6e6", 0.65));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const k = Math.sin(t * 6 + i * 2 + s) * 3; line(g, CX + s * 14, 66 + i * 8, CX + s * 34, 60 + i * 13 + k, "#5a1f38", 3); line(g, CX + s * 34, 60 + i * 13 + k, CX + s * 38, 72 + i * 13 + k, "#5a1f38", 2); }
    ball(g, CX, 82, 21, "#c93f72", 23); for (let i = 0; i < 4; i++) ell(g, CX, 70 + i * 9, 18 - Math.abs(i - 1) * 2, 2, "#7a2446");
    ball(g, CX, 54, 15, "#ff7aa8", 13); ball(g, CX, 36, 16, "#ff94b9", 14);
    eye(g, CX - 8, 35, 6, b, "#8a1f4d"); eye(g, CX + 8, 35, 6, b, "#8a1f4d"); tri(g, [CX - 7, 46], [CX - 2, 46], [CX - 6, 54], "#fff"); tri(g, [CX + 7, 46], [CX + 2, 46], [CX + 6, 54], "#fff");
    box(g, CX - 11, 18, 22, 6, "#ffc94d"); for (let i = 0; i < 3; i++) tri(g, [CX - 11 + i * 7.5, 18], [CX - 4 + i * 7.5, 18], [CX - 8 + i * 7.5, 9], "#ffc94d"); box(g, CX - 2, 20, 4, 3, "#ff5a5f");
  },
  clock(g, b) {
    const { t } = b, p = Math.sin(t * 3) * 15;
    line(g, CX, 80, CX + p, 104, "#a8812f", 3); ball(g, CX + p, 104, 7, "#ffd166");
    slab(g, CX - 22, 14, 10, 12, "#a8812f"); slab(g, CX + 12, 14, 10, 12, "#a8812f"); ball(g, CX - 20, 17, 9, "#d9a83e", 7); ball(g, CX + 20, 17, 9, "#d9a83e", 7);
    ball(g, CX, 54, 37, "#8a6a28"); ell(g, CX, 54, 31, 31, "#f4ecd2"); ell(g, CX + 3, 57, 28, 28, "#fffbea");
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; box(g, CX + Math.cos(a) * 27 - 1, 54 + Math.sin(a) * 27 - 1, i % 3 ? 2 : 4, i % 3 ? 2 : 4, "#4a3a18"); }
    eye(g, CX - 11, 45, 7, b, "#d9532f"); eye(g, CX + 11, 45, 7, b, "#d9532f"); box(g, CX - 14, 63, 28, 11, "#2a1a10"); teeth(g, CX - 14, 63, 28, 6, 5); for (let i = 0; i < 6; i++) tri(g, [CX - 14 + i * 4.7, 74], [CX - 9.4 + i * 4.7, 74], [CX - 11.7 + i * 4.7, 69], "#f4f4fa");
    const a1 = t * 2.4, a2 = t * 0.5; line(g, CX, 54, CX + Math.cos(a1) * 25, 54 + Math.sin(a1) * 25, "#12121b", 2); line(g, CX, 54, CX + Math.cos(a2) * 16, 54 + Math.sin(a2) * 16, "#ff5a5f", 3); ell(g, CX, 54, 3, 3, "#12121b");
  },
  fog(g, b) {
    const { t } = b;
    for (let i = 0; i < 16; i++) { const a = i * 0.9 + t * 0.4, r = 14 + (i % 5) * 7; ell(g, CX + Math.cos(a) * r, 58 + Math.sin(a * 1.3) * r * 0.65, 15 + Math.sin(t * 2 + i) * 3, 12, b.stun ? mix("#4ade80", "#ffffff", 0.3) : i % 3 ? rgba("#c9d8d2", 0.42) : rgba("#8fb0a4", 0.5)); }
    [[-16, 48, 7], [13, 44, 9], [-3, 63, 5], [24, 63, 4], [-27, 66, 4]].forEach(([x, y, r], i) => { if (b.stun || Math.sin(t * 1.4 + i * 2) > -0.6) eye(g, CX + x + Math.sin(t + i) * 3, y + Math.cos(t * 1.2 + i) * 3, r, b, "#2f9d5a"); });
    for (let i = 0; i < 3; i++) { const y = 82 + i * 6; for (let x = 0; x < 9; x++) box(g, CX - 26 + x * 6 + Math.sin(t * 3 + x + i) * 2, y, 4, 2, rgba("#e6f4ee", 0.55 - i * 0.15)); }
  },
  pert(g, b) {
    const { t } = b;
    for (let i = 0; i < 6; i++) ell(g, CX, 98 - i * 7, 22 - i * 1.5, 6, i % 2 ? "#1f3b52" : "#2a4d69");
    const F: [string, number][] = [["#4ade80", 0], ["#ffd166", 1], ["#ff5a5f", 2]], front = Math.floor(t / 3) % 3;
    const ord = [0, 1, 2].map((i) => { const a = (i - front) * Math.PI * 2 / 3 + Math.PI / 2 + Math.sin(t * 2) * 0.12; return { i, x: CX + Math.cos(a) * 34, y: 44 + Math.sin(a) * 14, z: Math.sin(a) }; }).sort((p, q) => p.z - q.z);
    for (const { i, x, y, z } of ord) {
      const c = F[i][0], r = 15 + z * 5; ball(g, x, y, r, z < 0 ? dark(c, 0.35) : c, r * 1.15);
      eye(g, x - r * 0.4, y - 4, r * 0.27, b, "#12121b"); eye(g, x + r * 0.4, y - 4, r * 0.27, b, "#12121b");
      if (i === 0) for (let k = -4; k <= 4; k++) box(g, x + k * r / 9, y + 9 - k * k / 4, 2, 2, "#12121b"); else if (i === 1) box(g, x - r * 0.4, y + 7, r * 0.8, 2, "#12121b"); else ell(g, x, y + 8, r * 0.3, r * 0.36 + Math.sin(t * 12), "#12121b");
    }
  },
  dash(g, b) {
    const { t } = b, ok = !b.stun;
    for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, k = i % 3; for (let q = 0; q < 9; q++) ell(g, CX + s * (24 + q * 3.6), 62 + k * 10 + Math.sin(t * 3 + q * 0.7 + i) * 6 + q * 1.4, 2.6, 2.6, q === 8 ? "#4ade80" : "#3a3633"); }
    slab(g, CX - 6, 80, 12, 14, "#4a4541"); slab(g, CX - 20, 93, 40, 7, "#4a4541");
    slab(g, CX - 40, 16, 80, 66, "#5a5450"); box(g, CX - 36, 20, 72, 58, ok ? "#0c1f14" : "#2a0d10");
    for (let i = 0; i < 9; i++) { const h = ok ? 10 + i * 3 + Math.sin(t * 5 + i) * 3 : 6 + ((i * 7) % 13); box(g, CX - 33 + i * 7.6, 75 - h, 5, h, ok ? "#2f9d5a" : "#a83a42"); }
    eye(g, CX - 13, 42, 9, b, "#4ade80"); eye(g, CX + 13, 42, 9, b, "#4ade80"); for (let k = -7; k <= 7; k++) box(g, CX + k * 2.4, ok ? 62 - k * k / 8 : 57 + k * k / 8, 3, 3, ok ? "#4ade80" : "#ff5a5f");
    box(g, CX + 26, 24, 6, 2, "#fff"); box(g, CX + 28, 22, 2, 6, "#fff");
  },
  cone(g, b) {
    const { t } = b, m = Math.sin(t * 2) * 2;
    tri(g, [CX - 25, 58], [CX + 25, 58], [CX, 110], "#d99a52"); for (let i = 0; i < 6; i++) { line(g, CX - 22 + i * 8, 60, CX - 10 + i * 4, 60 + (i < 3 ? 26 + i * 6 : 40 - i * 5), "#a86c30"); line(g, CX + 22 - i * 8, 60, CX + 10 - i * 4, 60 + (i < 3 ? 26 + i * 6 : 40 - i * 5), "#a86c30"); }
    slab(g, CX - 28, 53, 56, 9, "#e8b068");
    ball(g, CX - 19, 42 + m, 18, "#ff9dc4"); ball(g, CX + 19, 42 - m, 18, "#8be9fd"); ball(g, CX, 24 + m, 20, "#fff1d6");
    for (let i = 0; i < 6; i++) { const q = (t * 0.7 + i * 0.37) % 1; ell(g, CX - 25 + i * 10, 55 + q * 15, 3, 4 + q * 3, ["#ff9dc4", "#fff1d6", "#8be9fd"][i % 3]); }
    for (let i = 0; i < 9; i++) box(g, CX - 14 + ((i * 11) % 28), 9 + ((i * 7) % 13) + m, 4, 2, ["#ff5a5f", "#7088ff", "#4ade80"][i % 3]);
    ball(g, CX + 2, 3 + m, 5, "#ff3d52"); eye(g, CX - 8, 26 + m, 6, b, "#c9507f"); eye(g, CX + 8, 26 + m, 6, b, "#c9507f"); box(g, CX - 9, 36 + m, 18, 6, "#5a2438"); teeth(g, CX - 9, 36 + m, 18, 5, 4);
  },
  failure(g, b) {
    const { t, phase } = b, c = ["#ff5a5f", "#ff3d7f", "#ffffff"][phase] ?? "#ff5a5f";
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 0.5, r = 46 + Math.sin(t * 4 + i) * 6; tri(g, [CX + Math.cos(a - 0.13) * 30, 56 + Math.sin(a - 0.13) * 28], [CX + Math.cos(a + 0.13) * 30, 56 + Math.sin(a + 0.13) * 28], [CX + Math.cos(a) * r, 56 + Math.sin(a) * r * 0.9], i % 2 ? "#3a0d18" : "#5e1424"); }
    for (const s of [-1, 1]) { for (let k = 0; k < 8; k++) ball(g, CX + s * (23 + k * 3.4), 32 - k * 3.4 + (k > 4 ? (k - 4) * 3 : 0), 6 - k * 0.55, "#c9c2cc"); }
    ball(g, CX, 52, 31, "#2a0c16", 29); ell(g, CX, 49, 27, 24, "#47111f"); slab(g, CX - 19, 70, 38, 15, "#2a0c16");
    eye(g, CX - 13, 48, 9, b, c); eye(g, CX + 13, 48, 9, b, c); line(g, CX - 25, 34, CX - 6, 42, "#12060b", 4); line(g, CX + 25, 34, CX + 6, 42, "#12060b", 4); tri(g, [CX, 57], [CX - 4, 64], [CX + 4, 64], "#12060b");
    box(g, CX - 17, 71, 34, 11, c); for (let i = 0; i < 6; i++) { tri(g, [CX - 17 + i * 5.7, 70], [CX - 11.3 + i * 5.7, 70], [CX - 14 + i * 5.7, 77], "#fff"); tri(g, [CX - 17 + i * 5.7, 83], [CX - 11.3 + i * 5.7, 83], [CX - 14 + i * 5.7, 76], "#fff"); }
    // глитч: сдвинутые полосы
    for (let i = 0; i < 2 + phase * 2; i++) { const y = Math.floor((Math.sin(t * 13 + i * 5) * 0.5 + 0.5) * 84) + 8, h = 3 + i % 3, d = Math.sin(t * 31 + i) * 8; g.drawImage(g.canvas, 0, y, BW, h, Math.round(d), y, BW, h); }
  },
};

/* ── атаки ── */
export interface Arena { x0: number; y0: number; x1: number; y1: number }
export interface Fight {
  x: number; y: number; hx: number; hy: number; phase: number; arena: Arena; color: string; foes: number;
  px: () => number; py: () => number; rnd: () => number;
  shoot: (x: number, y: number, a: number, v: number, o?: { homing?: number; r?: number; life?: number }) => void;
  mark: (x: number, y: number, r: number, delay: number) => void;
  zone: (x: number, y: number, w: number, h: number, delay: number, dur: number) => void;
  beam: (a: number, spin: number, delay: number, dur: number) => void;
  ring: (v: number) => void;
  summon: (n: number) => void;
  fx: (s: "boom" | "shoot" | "dash") => void;
  puff: (x: number, y: number) => void;
  /** направление предупреждения перед рывком */
  beamless?: number | null;
}
type Script = Generator<number, void, void>;
const PI2 = Math.PI * 2;

export const ATTACK: Record<AttackName, (b: Fight) => Script> = {
  *radial(b) { for (let k = 0; k < 3 + b.phase; k++) { const n = 12 + b.phase * 3, o = k * 0.17; b.fx("shoot"); for (let i = 0; i < n; i++) b.shoot(b.x, b.y, o + i * PI2 / n, 62 + b.phase * 8); yield 0.72 - b.phase * 0.08; } },
  *aimed(b) { for (let k = 0; k < 4 + b.phase; k++) { const a = Math.atan2(b.py() - b.y, b.px() - b.x), m = 1 + b.phase; b.fx("shoot"); for (let i = -m; i <= m; i++) b.shoot(b.x, b.y, a + i * 0.2, 96); yield 0.55; } },
  *spiral(b) { const arms = 2 + b.phase, d = b.rnd() < 0.5 ? 1 : -1; for (let k = 0; k < 34; k++) { if (k % 3 === 0) b.fx("shoot"); for (let i = 0; i < arms; i++) b.shoot(b.x, b.y, d * k * 0.23 + i * PI2 / arms, 66); yield 0.09; } },
  *rain(b) { for (let k = 0; k < 4 + b.phase; k++) { b.mark(b.px(), b.py(), 19, 0.85); for (let i = 0; i < 3 + b.phase * 2; i++) b.mark(b.arena.x0 + b.rnd() * (b.arena.x1 - b.arena.x0), b.arena.y0 + b.rnd() * (b.arena.y1 - b.arena.y0), 16, 0.7 + b.rnd() * 0.5); yield 0.62; } yield 0.7; },
  *charge(b) {
    for (let k = 0; k < 2 + b.phase; k++) {
      const a = Math.atan2(b.py() - b.y, b.px() - b.x); b.beamless = a; yield 0.55; b.beamless = null; b.fx("dash");
      for (let i = 0; i < 22; i++) { b.x += Math.cos(a) * 7; b.y += Math.sin(a) * 7; clampTo(b); if (i % 4 === 0) b.puff(b.x, b.y + 16); yield 0.016; }
      b.fx("boom"); for (let i = 0; i < 8 + b.phase * 2; i++) b.shoot(b.x, b.y, i * PI2 / (8 + b.phase * 2), 58); yield 0.55;
    }
    for (let i = 0; i < 26; i++) { b.x += (b.hx - b.x) * 0.16; b.y += (b.hy - b.y) * 0.16; yield 0.016; }
  },
  *laser(b) { const n = 2 + Math.min(2, b.phase), a = b.rnd() * PI2, d = b.rnd() < 0.5 ? 1 : -1; for (let i = 0; i < n; i++) b.beam(a + i * PI2 / n, d * (0.5 + b.phase * 0.09), 0.95, 3.4); yield 4.5; },
  *quad(b) { const { x0, y0, x1, y1 } = b.arena, w = (x1 - x0) / 2, h = (y1 - y0) / 2; for (let k = 0; k < 3 + b.phase; k++) { const safe = Math.floor(b.rnd() * 4); for (let i = 0; i < 4; i++) if (i !== safe && (b.phase > 0 || (i + 2) % 4 !== safe)) b.zone(x0 + (i % 2) * w, y0 + (i >> 1) * h, w, h, 1.25 - b.phase * 0.1, 0.4); yield 1.75; } },
  *wall(b) { const { x0, y0, x1, y1 } = b.arena; for (let k = 0; k < 3 + b.phase; k++) { const side = k % 2, len = side ? y1 - y0 : x1 - x0, gap = 26 + b.rnd() * (len - 52); b.fx("shoot"); for (let p = 6; p < len; p += 12) if (Math.abs(p - gap) > 21) side ? b.shoot(x0 + 3, y0 + p, 0, 70) : b.shoot(x0 + p, y0 + 3, Math.PI / 2, 60); yield 1.25; } yield 0.5; },
  *summon(b) { if (b.foes < 5) b.summon(2 + b.phase); yield 1.4; const n = 10; for (let i = 0; i < n; i++) b.shoot(b.x, b.y, i * PI2 / n, 56); yield 0.8; },
  *homing(b) { for (let k = 0; k < 3 + b.phase; k++) { b.fx("shoot"); b.shoot(b.x, b.y, Math.atan2(b.py() - b.y, b.px() - b.x) + (k % 2 ? 0.9 : -0.9), 58, { homing: 1.7, r: 5, life: 4.2 }); yield 0.6; } yield 0.6; },
  *blink(b) { for (let k = 0; k < 3; k++) { b.puff(b.x, b.y); b.x = b.arena.x0 + 45 + b.rnd() * (b.arena.x1 - b.arena.x0 - 90); b.y = b.arena.y0 + 35 + b.rnd() * (b.arena.y1 - b.arena.y0 - 85); b.puff(b.x, b.y); b.fx("dash"); yield 0.42; const n = 8 + b.phase * 2; for (let i = 0; i < n; i++) b.shoot(b.x, b.y, i * PI2 / n + k * 0.3, 70); yield 0.6; } for (let i = 0; i < 24; i++) { b.x += (b.hx - b.x) * 0.16; b.y += (b.hy - b.y) * 0.16; yield 0.016; } },
  *ring(b) { for (let k = 0; k < 3 + b.phase; k++) { b.fx("boom"); b.ring(82 + b.phase * 10); yield 1.15; } yield 0.6; },
  *checker(b) { const { x0, y0, x1, y1 } = b.arena, n = 6, m = 4, w = (x1 - x0) / n, h = (y1 - y0) / m; for (let k = 0; k < 3 + b.phase; k++) { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j + k) % 2) b.zone(x0 + i * w, y0 + j * h, w, h, 0.95, 0.32); yield 1.4; } },
};

function clampTo(b: Fight) { b.x = Math.max(b.arena.x0 + 22, Math.min(b.arena.x1 - 22, b.x)); b.y = Math.max(b.arena.y0 + 18, Math.min(b.arena.y1 - 26, b.y)); }
