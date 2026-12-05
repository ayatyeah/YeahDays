/**
 * Сцена служебных экранов (404, ошибка, нет сети): большое слово из живой
 * символьной фактуры, вокруг — орнаменты, которые слетаются, «дышат» и
 * расходятся от курсора. Как начальный экран, только слово другое.
 *
 * glitch  — короткие сдвиги полос (ошибка);
 * flicker — слово дважды «моргает», будто пропал сигнал (нет сети).
 */

import { canvas2, clamp01, easeOut, hash, ornaments, type Shape } from "./ornaments";

export interface WordSceneOpts {
  word: string;
  /** цвет акцентной фактуры: тень слова и орнаменты */
  tone: string;
  /** цвет основной фактуры слова */
  wordBase?: string;
  glitch?: boolean;
  flicker?: boolean;
  /** прозрачность орнаментов */
  ornA?: number;
  mono: string;
  sans: string;
  reduce: boolean;
}

type Lay = { s: Shape; ax: number; ay: number; R: number; a: number };

export function createWordScene(el: HTMLCanvasElement, o: WordSceneOpts): (() => void) | null {
  const c2 = canvas2(el, o.mono);
  if (!c2) return null;
  const { ctx } = c2;
  const { CROSS, ROSETTE, WINGS, DAGGER, SPARK } = ornaments();
  const DESK: Lay[] = [
    { s: CROSS, ax: 0.1, ay: 0.8, R: 165, a: 0 }, { s: DAGGER, ax: 0.93, ay: 0.7, R: 205, a: 0.16 },
    { s: ROSETTE, ax: 0.22, ay: 0.13, R: 92, a: 0.2 }, { s: WINGS, ax: 0.8, ay: 0.14, R: 84, a: -0.08 },
    { s: SPARK, ax: 0.94, ay: 0.1, R: 24, a: 0.3 }, { s: SPARK, ax: 0.07, ay: 0.4, R: 18, a: 0 },
    { s: SPARK, ax: 0.3, ay: 0.9, R: 22, a: 0.2 }, { s: SPARK, ax: 0.66, ay: 0.88, R: 30, a: 0.3 }, { s: SPARK, ax: 0.5, ay: 0.06, R: 13, a: 0.2 },
  ];
  const MOB: Lay[] = [
    { s: ROSETTE, ax: 0.2, ay: 0.09, R: 56, a: 0.2 }, { s: WINGS, ax: 0.82, ay: 0.1, R: 46, a: -0.08 },
    { s: CROSS, ax: 0.12, ay: 0.86, R: 40, a: 0 }, { s: DAGGER, ax: 0.88, ay: 0.84, R: 58, a: 0.3 },
    { s: SPARK, ax: 0.5, ay: 0.05, R: 10, a: 0.2 }, { s: SPARK, ax: 0.93, ay: 0.46, R: 12, a: 0.3 }, { s: SPARK, ax: 0.07, ay: 0.5, R: 10, a: 0 }, { s: SPARK, ax: 0.5, ay: 0.95, R: 11, a: 0.2 },
  ];
  const reduce = o.reduce, ornA = o.ornA ?? 1;
  let LAY = DESK, mob = false, sc = 1, cols = 0, rows = 0, cw = 7;
  let dots: [number, number][] = [];
  let orn: { px: number; py: number }[] = [];
  let word: { fs: number; cy: number; letters: [string, number][]; left0: number } | null = null;
  let mouse: { x: number; y: number } | null = null;

  const setup = () => {
    if (!c2.setup()) return;
    const { W, H } = c2;
    ctx.font = "500 11px " + o.mono;
    cw = ctx.measureText("M").width || 7;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / 14);
    dots = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (hash(c * 7 + 3, r * 13 + 1) < 0.004) dots.push([c, r]);
    sc = Math.max(0.5, Math.min(1.25, Math.min(W / 1440, H / 900)));
    mob = W < 600; LAY = mob ? MOB : DESK;
    ctx.save(); ctx.font = "800 100px " + o.sans;
    const w100 = ctx.measureText(o.word).width || 100;
    const fs = Math.min(mob ? W * 0.5 : 330, ((mob ? W * 0.84 : Math.min(W * 0.6, 820)) / w100) * 100);
    ctx.font = "800 " + fs + "px " + o.sans;
    const total = ctx.measureText(o.word).width; let lx = W / 2 - total / 2; const letters: [string, number][] = [];
    for (const L of o.word) { letters.push([L, lx]); lx += ctx.measureText(L).width; }
    ctx.restore();
    const cy = H * (mob ? 0.34 : 0.36);
    word = { fs, cy, letters, left0: letters[0][1] };
    el.parentElement?.style.setProperty("--yg-cta", Math.round(cy + fs * 0.42 + (mob ? 26 : 34)) + "px");
    orn = LAY.map(() => ({ px: 0, py: 0 }));
  };
  setup();
  let alive = true;
  document.fonts?.ready.then(() => { if (alive) setup(); });
  window.addEventListener("resize", setup);
  const onMove = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; };
  window.addEventListener("pointermove", onMove);

  const t0 = performance.now();
  let ot = -1, glUntil = 0, glNext = 1.6;
  let gl: { y: number; h: number; dx: number }[] = [];
  const draw = (now: number) => {
    const { W, H } = c2;
    if (!W || !word) return;
    const t = (now - t0) / 1000, T = reduce ? 99 : t;
    const dt = ot < 0 ? 0 : Math.min(0.1, t - ot); ot = t;
    const mx = mouse ? mouse.x : -9999, my = mouse ? mouse.y : -9999, sway = reduce ? 0 : 1;
    // слово и сбои
    let bands: { y: number; h: number; dx: number }[] | undefined;
    const w = word;
    if (o.glitch && !reduce) {
      if (t > glNext) {
        glUntil = t + 0.16 + Math.random() * 0.12; glNext = t + 1.8 + Math.random() * 2.2;
        gl = Array.from({ length: 7 }, () => ({ y: Math.max(0, w.cy - w.fs * 0.45 + Math.random() * w.fs * 0.9), h: 4 + Math.random() * 22, dx: (Math.random() - 0.5) * 34 }));
      }
      if (t < glUntil) bands = [{ y: 0, h: H, dx: 0 }, ...gl];
    }
    let wa = 1;
    if (o.flicker && !reduce) { const ph = t % 3.4; if ((ph > 2.6 && ph < 2.68) || (ph > 2.76 && ph < 2.82) || (ph > 2.9 && ph < 3.05)) wa = 0.22; }
    const off = Math.max(4, w.fs * 0.03);
    c2.paint(reduce ? 3 : t, o.tone, o.wordBase ?? "#EDEDEF", o.tone, mx, my, [w.cy - w.fs * 0.62, w.cy + w.fs * 0.62 + off * 1.2], reduce);
    ctx.clearRect(0, 0, W, H);
    // мерцающие точки (клетки выбраны заранее)
    const tw = Math.floor(t * 1.5);
    ctx.fillStyle = "rgba(200,203,212,0.18)"; ctx.font = "500 11px " + o.mono; ctx.textBaseline = "top";
    for (const [c, r] of dots) if (hash(c + tw, r) < 0.75) ctx.fillText(".", c * cw, r * 14);
    const letters = (m: CanvasRenderingContext2D, ox: number, oy: number, a: number) => {
      m.save(); m.font = "800 " + w.fs + "px " + o.sans; m.textBaseline = "middle";
      m.translate(w.left0, w.cy);
      w.letters.forEach((L, i) => { const e = easeOut((T - 0.3 - i * 0.09) / 0.7); if (e <= 0) return; m.globalAlpha = e * a; m.fillText(L[0], L[1] - w.left0 + ox, oy + (1 - e) * 22 * sc); });
      m.restore();
    };
    // Акцентная фактура одним проходом: орнаменты и тень слова.
    // Во время сбоя тень идёт отдельным слоем — полосы сдвигают только слово.
    c2.layer((m) => {
      for (let i = 0; i < LAY.length; i++) {
        const q = LAY[i], st = orn[i];
        const e = easeOut((T - 0.1 - i * 0.07) / 1.6);
        let x = q.ax * W, y = q.ay * H;
        const vx = x - W / 2, vy = y - H * 0.4, vl = Math.hypot(vx, vy) || 1, fly = Math.max(W, H) * 0.7 * (1 - e);
        x += (vx / vl) * fly + sway * Math.sin(t * 0.37 + i * 1.7) * 5 * sc;
        y += (vy / vl) * fly + sway * Math.cos(t * 0.29 + i) * 7 * sc;
        if (!reduce) {
          const dx = x + st.px - mx, dy = y + st.py - my, dd = Math.hypot(dx, dy);
          if (dd < 220 && dd > 1) { const kk = (1 - dd / 220) * 240 * dt; st.px += (dx / dd) * kk; st.py += (dy / dd) * kk; }
          const damp = 1 - Math.min(1, 1.4 * dt); st.px *= damp; st.py *= damp;
        }
        const a = q.a + (1 - e) * 1.6 * (i % 2 ? 1 : -1) + sway * Math.sin(t * 0.21 + i) * 0.06;
        m.globalAlpha = ornA;
        c2.put(m, q.s, x + st.px, y + st.py, a, q.R * (mob ? 1 : sc) * (0.5 + 0.5 * e));
      }
      if (!bands) letters(m, off, off * 1.15, 0.6 * wa);
    }, 1, "accent");
    if (bands) c2.layer((m) => letters(m, off, off * 1.15, 1), 0.6 * wa, "accent", bands);
    c2.layer((m) => letters(m, 0, 0, 1), wa, "light", bands);
  };
  let raf = 0, lastF = 0;
  // 60 кадров; на экранах 120 Гц — каждый второй кадр браузера.
  const loop = (now: number) => { raf = requestAnimationFrame(loop); if (now - lastF < 1000 / 30) return; lastF = now; draw(now); };
  if (reduce) { draw(performance.now()); document.fonts?.ready.then(() => { if (alive) draw(performance.now()); }); }
  else raf = requestAnimationFrame(loop);
  return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", setup); window.removeEventListener("pointermove", onMove); };
}
