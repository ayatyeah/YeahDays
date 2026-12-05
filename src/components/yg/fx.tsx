"use client";

/**
 * Эффекты нового интерфейса (21st.dev / Magic UI): расшифровка текста,
 * символьная заливка главной кнопки, луч за курсором и живые рисунки
 * праздников. Всё рисуется на canvas и анимирует только transform/opacity.
 */

import { useEffect, useRef, useState } from "react";

export const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Шрифт из next/font: переменная задана на корне .yg. */
export function cssFont(el: Element | null, name: "--yg-sans" | "--yg-mono", fallback: string): string {
  if (!el) return fallback;
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return v || fallback;
}

/** Луч за курсором: кнопка получает --x/--y. */
export function spotMove(e: React.MouseEvent<HTMLElement>) {
  const b = e.currentTarget;
  const r = b.getBoundingClientRect();
  b.style.setProperty("--x", e.clientX - r.left + "px");
  b.style.setProperty("--y", e.clientY - r.top + "px");
}

const GLY = "@#%&*+$=/";

function runScramble(el: HTMLElement, text: string) {
  const anyEl = el as HTMLElement & { _yg?: number };
  if (reducedMotion()) { el.textContent = text; return; }
  clearInterval(anyEl._yg);
  let f = 0;
  const total = 16;
  anyEl._yg = window.setInterval(() => {
    f++;
    const done = Math.floor((text.length * f) / total);
    let out = "";
    for (let i = 0; i < text.length; i++) out += i < done || text[i] === " " ? text[i] : GLY[(Math.random() * GLY.length) | 0];
    el.textContent = out;
    if (f >= total) { clearInterval(anyEl._yg); el.textContent = text; }
  }, 34);
}

/** Текст «расшифровывается» из символов при появлении и (hover) при наведении на кнопку. */
export function Scramble({ text, delay = 0, hover = false, className }: { text: string; delay?: number; hover?: boolean; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const t = window.setTimeout(() => runScramble(el, text), delay);
    const btn = hover ? el.closest("button") : null;
    const enter = () => runScramble(el, text);
    btn?.addEventListener("mouseenter", enter);
    return () => {
      clearTimeout(t);
      clearInterval((el as HTMLElement & { _yg?: number })._yg);
      el.textContent = text;
      btn?.removeEventListener("mouseenter", enter);
    };
  }, [text, delay, hover]);
  return <span ref={ref} className={className}>{text}</span>;
}

/* ---------- символьная заливка главной кнопки ---------- */

interface TexItem { c: HTMLCanvasElement; b: HTMLElement; x: CanvasRenderingContext2D; mx: number; my: number; in: boolean; s: Float32Array | null; w: number; h: number; cols: number; rows: number; font: string }
const texItems = new Set<TexItem>();
let texRaf = 0;
const TEX_CH = "@#%&*+=:.";

function texSize(o: TexItem) {
  const r = o.b.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
  if (!r.width) return;
  o.w = r.width; o.h = r.height;
  o.c.width = r.width * d; o.c.height = r.height * d;
  o.x.setTransform(d, 0, 0, d, 0, 0);
  o.cols = Math.ceil(r.width / 7); o.rows = Math.ceil(r.height / 10);
  o.s = Float32Array.from({ length: o.cols * o.rows }, Math.random);
}

function texDraw(o: TexItem, t: number) {
  const x = o.x;
  x.clearRect(0, 0, o.w, o.h);
  x.font = "600 9px " + o.font;
  x.textBaseline = "top";
  const sweep = ((t * 0.09) % (o.w + 260)) - 130;
  for (let j = 0; j < o.rows; j++) for (let i = 0; i < o.cols; i++) {
    const k = j * o.cols + i, sd = o.s![k], px = i * 7, py = j * 10;
    const g = Math.max(0, 1 - Math.abs(px + py * 0.7 - sweep) / 46);
    const n = o.in ? Math.max(0, 1 - Math.hypot(px + 3 - o.mx, py + 5 - o.my) / 62) : 0;
    const ci = n > 0.25 ? (Math.random() * TEX_CH.length) | 0 : Math.floor(sd * 90 + t * 0.0025 * (0.3 + sd)) % TEX_CH.length;
    x.fillStyle = "rgba(11,11,13," + (0.1 + 0.1 * sd + 0.22 * g + 0.3 * n) + ")";
    x.fillText(TEX_CH[ci], px, py);
  }
}

let texLast = 0;
function texLoop(t: number) {
  texRaf = requestAnimationFrame(texLoop);
  if (t - texLast < 83) return;
  texLast = t;
  for (const o of texItems) {
    if (!o.c.isConnected) { texItems.delete(o); continue; }
    if (!o.c.offsetParent) continue;
    if (!o.s || o.w !== o.b.getBoundingClientRect().width) texSize(o);
    if (o.s) texDraw(o, t);
  }
  if (!texItems.size) { cancelAnimationFrame(texRaf); texRaf = 0; }
}

/** Canvas внутри кнопки (класс yg-btex); видна, когда у предка есть yg-b-ascii. */
export function BtnTex() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, b = c?.parentElement, x = c?.getContext("2d");
    if (!c || !b || !x) return;
    const o: TexItem = { c, b, x, mx: -999, my: -999, in: false, s: null, w: 0, h: 0, cols: 0, rows: 0, font: cssFont(c, "--yg-mono", "monospace") };
    const move = (e: PointerEvent) => { const r = b.getBoundingClientRect(); o.mx = e.clientX - r.left; o.my = e.clientY - r.top; o.in = true; };
    const leave = () => { o.in = false; };
    b.addEventListener("pointermove", move);
    b.addEventListener("pointerleave", leave);
    texItems.add(o);
    let first = 0;
    if (reducedMotion()) first = requestAnimationFrame(() => { if (c.offsetParent) { texSize(o); if (o.s) texDraw(o, 0); } });
    else if (!texRaf) texRaf = requestAnimationFrame(texLoop);
    return () => {
      cancelAnimationFrame(first);
      texItems.delete(o);
      b.removeEventListener("pointermove", move);
      b.removeEventListener("pointerleave", leave);
    };
  }, []);
  return <canvas className="yg-btex" ref={ref} aria-hidden="true" />;
}

/* ---------- живые рисунки праздников ---------- */

interface HolItem { c: HTMLCanvasElement; x: CanvasRenderingContext2D; k: string; big: boolean; s: Float32Array | null; w: number; h: number; cols: number; rows: number; lt?: number; p: { x: number; y: number; v: number; c: string; a: number; ph: number }[] | null; font: string }
const holItems = new Set<HolItem>();
let holRaf = 0;
const CW = 7, CH = 11;

function holSize(o: HolItem) {
  const r = o.c.getBoundingClientRect(), dp = Math.min(window.devicePixelRatio || 1, 2);
  if (!r.width || !r.height) return;
  o.w = r.width; o.h = r.height;
  o.c.width = Math.round(r.width * dp); o.c.height = Math.round(r.height * dp);
  o.x.setTransform(dp, 0, 0, dp, 0, 0);
  o.cols = Math.ceil(r.width / CW); o.rows = Math.ceil(r.height / CH);
  o.s = Float32Array.from({ length: o.cols * o.rows }, Math.random);
  o.p = null;
}

function holDraw(o: HolItem, t: number) {
  const x = o.x, w = o.w, h = o.h, k = o.k, cols = o.cols, rows = o.rows, S2 = o.s!;
  const dt = o.lt ? Math.min(0.1, t - o.lt) : 0;
  o.lt = t;
  x.clearRect(0, 0, w, h);
  x.font = "600 10px " + o.font;
  x.textBaseline = "top";
  const put = (c: string, px: number, py: number, rgb: string, a: number) => { if (a < 0.03) return; x.fillStyle = "rgba(" + rgb + "," + (a > 1 ? 1 : a) + ")"; x.fillText(c, px, py); };
  const cx = w / 2, cy = h / 2, mn = Math.min(w, h);
  if (k === "ny") {
    if (!o.p) o.p = Array.from({ length: Math.round((w * h) / 1100) }, () => ({ x: Math.random() * w, y: Math.random() * h, v: 10 + Math.random() * 28, c: "*+."[(Math.random() * 3) | 0], a: 0.3 + Math.random() * 0.6, ph: Math.random() * 6 }));
    for (const q of o.p) { q.y += q.v * dt; q.x += Math.sin(t * 0.8 + q.ph) * 8 * dt; if (q.y > h) { q.y = -12; q.x = Math.random() * w; } put(q.c, q.x, q.y, "225,238,255", q.a); }
    for (let i = 0; i < cols; i++) { const hh = 1 + Math.round(1.6 + Math.sin(i * 0.37) * 1.3); for (let j = 0; j < hh; j++) put(j < hh - 1 ? "#" : ".", i * CW, h - (j + 1) * CH, "225,238,255", 0.16 + j * 0.07); }
    return;
  }
  const hz = k === "vac" ? (o.big ? h * 0.7 : h * 0.12) : 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const sd = S2[j * cols + i], px = i * CW, py = j * CH, dx = px + 3.5 - cx;
    if (k === "indep") {
      if (i < 2 || i >= cols - 2) { put((j + (i < 2 ? 0 : 2)) % 4 < 2 ? "{" : "}", px, py, "255,210,63", 0.3 + 0.12 * Math.sin(t * 2 + j * 0.5)); continue; }
      if (o.big) {
        const R = mn * 0.2, ey = py + 5.5 - h * 0.35, de = Math.hypot(dx, ey);
        if (de < R * 0.62) continue;
        const ray = Math.pow(Math.max(0, Math.cos(Math.atan2(ey, dx) * 16 + t * 0.3)), 10), fall = 1 - (de - R * 0.62) / (mn * 0.75);
        if (fall > 0 && ray > 0.12) { put(ray > 0.6 ? "*" : ".", px, py, "255,210,63", ray * fall * 0.85); continue; }
      } else {
        const ray = Math.pow(Math.max(0, Math.sin((px * 0.6 + py) * 0.035 - t * 0.8)), 14);
        if (ray > 0.2) { put("/", px, py, "255,210,63", ray * 0.42); continue; }
      }
      if (sd < 0.16) put(".", px, py, "190,240,250", 0.1 + 0.08 * Math.sin(t * 1.3 + sd * 40));
    } else if (k === "xmas") {
      if (o.big) {
        const ey = py + 5.5 - h * 0.35, Rs = mn * 0.42, q = Math.sqrt(Math.abs(dx) / Rs) + Math.sqrt(Math.abs(ey) / Rs);
        if (q < 0.32) continue;
        if (q < 1) { put(q < 0.5 ? "#" : "*", px, py, "255,200,110", ((1 - q) * 1.2 + 0.12) * (0.85 + 0.15 * Math.sin(t * 2 + sd * 6)) * 0.5); continue; }
        if (Math.hypot(dx, ey) < Rs * 0.7 && sd < 0.35) { put(".", px, py, "255,210,140", (1 - Math.hypot(dx, ey) / (Rs * 0.7)) * 0.45); continue; }
      }
      if (sd < 0.07) { const tw = Math.max(0, Math.sin(t * (0.8 + sd * 14) + sd * 50)); put(tw > 0.85 ? "+" : ".", px, py, "255,220,150", tw * 0.75); }
    } else if (k === "vac") {
      if (py > hz) { const wv = Math.sin(px * 0.045 + t * 1.1 + j * 0.9), dep = (py - hz) / Math.max(1, h - hz); if (wv > 0.3) put("~", px, py, "150,228,228", (wv - 0.3) * 1.2 * (1 - dep * 0.55)); }
      else if (o.big) { const sx = px + 3.5 - w * 0.8, sy = py + 5.5 - hz, sdd = Math.hypot(sx, sy); if (sdd < mn * 0.16) put("o", px, py, "255,195,107", 0.5 * (1 - sdd / (mn * 0.16)) + 0.12); else if (sd < 0.05) put(".", px, py, "255,220,170", 0.18); }
      else if (sd < 0.05) put(".", px, py, "255,220,170", 0.18);
    }
  }
  void cy;
}

let holLast = 0;
function holLoop(now: number) {
  holRaf = requestAnimationFrame(holLoop);
  if (now - holLast < 60) return;
  holLast = now;
  for (const o of holItems) {
    if (!o.c.isConnected) { holItems.delete(o); continue; }
    if (!o.c.offsetParent) continue;
    const r = o.c.getBoundingClientRect();
    if (!o.s || Math.abs(r.width - o.w) > 1 || Math.abs(r.height - o.h) > 1) holSize(o);
    if (o.s) holDraw(o, now / 1000);
  }
  if (!holItems.size) { cancelAnimationFrame(holRaf); holRaf = 0; }
}

/** Символьный рисунок праздника: свой у каждого (k = indep | ny | xmas | vac). */
export function HolArt({ k, big = false }: { k: string; big?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, x = c?.getContext("2d");
    if (!c || !x) return;
    const o: HolItem = { c, x, k, big, s: null, w: 0, h: 0, cols: 0, rows: 0, p: null, font: cssFont(c, "--yg-mono", "monospace") };
    holItems.add(o);
    let first = 0;
    if (reducedMotion()) first = requestAnimationFrame(() => { holSize(o); if (o.s) holDraw(o, 3); });
    else if (!holRaf) holRaf = requestAnimationFrame(holLoop);
    return () => { cancelAnimationFrame(first); holItems.delete(o); };
  }, [k, big]);
  return <canvas className="yg-hol-cv" ref={ref} aria-hidden="true" />;
}

/** Плавный счётчик «12 пар» (number ticker). */
export function useTicker(value: number, format: (n: number) => string) {
  // Callback-ref через состояние: span может смонтироваться позже первого рендера.
  const [el, setEl] = useState<HTMLSpanElement | null>(null);
  const prev = useRef<number | null>(null);
  useEffect(() => {
    if (!el) return;
    const from = prev.current;
    prev.current = value;
    if (from == null || from === value || reducedMotion()) { el.textContent = format(value); return; }
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const q = Math.min(1, (now - t0) / 700), v = Math.round(from + (value - from) * (1 - Math.pow(1 - q, 3)));
      el.textContent = format(v);
      if (q < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, format, el]);
  return setEl;
}
