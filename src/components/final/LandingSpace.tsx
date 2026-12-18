"use client";

/**
 * Живой фон лендинга. Поле точек дышит и расходится кругами от курсора и
 * касаний, поверх плывут орнаменты ою-өрнек, залитые символами.
 *
 * Холст прилипает к экрану внутри своей секции, поэтому его размер — один
 * экран при любой длине страницы. До 30 кадров в секунду, фактура меняется
 * ~10 раз в секунду; вне экрана и в фоновой вкладке цикл останавливается,
 * при prefers-reduced-motion рисуется один неподвижный кадр.
 */

import { useEffect, useRef } from "react";
import { cssFont } from "../yg/fx";
import { hash, ornaments, type Shape } from "../yg/art/ornaments";
import styles from "./micro-landing.module.css";

const TAU = Math.PI * 2;
const FRAMES = 8, COLS = 40, ROWS = 24, CW = 6, CH = 10;
const SET = "@#%&*+=$";
const GAP = 26;

interface Piece { s: Shape; x: number; y: number; z: number; r: number; a: number; spin: number; px: number; py: number; glow: number }
interface Ripple { x: number; y: number; t: number }

/** Бесшовная плитка символов: FRAMES кадров, по которым бежит светлая волна. */
function tiles(color: string, mono: string, dpr: number): HTMLCanvasElement[] {
  return Array.from({ length: FRAMES }, (_, f) => {
    const c = document.createElement("canvas");
    c.width = Math.round(COLS * CW * dpr); c.height = Math.round(ROWS * CH * dpr);
    const x = c.getContext("2d");
    if (!x) return c;
    x.setTransform(c.width / (COLS * CW), 0, 0, c.height / (ROWS * CH), 0, 0);
    x.fillStyle = color;
    x.globalAlpha = 0.14; x.fillRect(0, 0, COLS * CW, ROWS * CH);
    x.font = "600 9px " + mono; x.textBaseline = "top";
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < COLS; i++) {
      const h = hash(i * 3 + 1, r * 5 + 2);
      const wave = Math.sin((i / COLS) * TAU * 2 + (r / ROWS) * TAU - (f / FRAMES) * TAU);
      x.globalAlpha = 0.62 + 0.38 * wave;
      x.fillText(SET[Math.floor(h * 41 + (h > 0.5 ? f : 0)) % SET.length], i * CW, r * CH);
    }
    return c;
  });
}

/** seed — своя раскладка орнаментов у каждой секции. */
export default function LandingSpace({ theme, strength = 1, seed = 0 }: { theme: string; strength?: number; seed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current, zone = canvas?.parentElement, ctx = canvas?.getContext("2d");
    if (!canvas || !zone || !ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const { CROSS, ROSETTE, WINGS, DAGGER, SPARK } = ornaments();
    const kinds = [ROSETTE, CROSS, SPARK, WINGS, DAGGER, SPARK];

    let W = 0, H = 0, dpr = 1, raf = 0, last = 0, visible = false, alive = true;
    let accent = "#244bcb";
    let patterns: CanvasPattern[] = [];
    let pieces: Piece[] = [];
    let ripples: Ripple[] = [];
    let auto = 0;
    const mouse = { x: -9999, y: -9999 };

    const draw = (now: number) => {
      if (!W || !H) return;
      const still = motion.matches, t = still ? 4 : now / 1000;
      const scrolled = canvas.getBoundingClientRect().top - zone.getBoundingClientRect().top;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Точки: спокойная волна по полю, бугор под курсором и круги от касаний.
      ripples = ripples.filter((p) => t - p.t < 2.6);
      const buckets: number[][] = [[], [], [], []];
      const top = -(scrolled % GAP);
      for (let y = top; y < H + GAP; y += GAP) for (let x = GAP / 2; x < W + GAP; x += GAP) {
        let lift = 0.5 + 0.5 * Math.sin(x * 0.0085 + (y + scrolled) * 0.012 - t * 0.9);
        lift *= lift * 0.55;
        let dx = 0, dy = 0;
        const mx = x - mouse.x, my = y - mouse.y, md = mx * mx + my * my;
        if (md < 28900) {
          const d = Math.sqrt(md) || 1, k = 1 - d / 170;
          lift += k * 0.9; dx += (mx / d) * k * 9; dy += (my / d) * k * 9;
        }
        for (const p of ripples) {
          const rx = x - p.x, ry = y - (p.y - scrolled), d = Math.hypot(rx, ry) || 1, age = t - p.t;
          const e = (d - age * 420) / 70;
          if (e > 2.4 || e < -2.4) continue;
          const k = Math.exp(-e * e) * (1 - age / 2.6);
          lift += k; dx += (rx / d) * k * 12; dy += (ry / d) * k * 12;
        }
        lift = Math.min(1, lift);
        buckets[Math.min(3, Math.floor(lift * 4))].push(x + dx, y + dy, 0.7 + lift * (W < 701 ? 0.9 : 1.3));
      }
      ctx.fillStyle = accent;
      buckets.forEach((b, i) => {
        ctx.globalAlpha = (0.16 + i * 0.17) * strength * (W < 701 ? 0.7 : 1);
        for (let k = 0; k < b.length; k += 3) ctx.fillRect(b[k] - b[k + 2], b[k + 1] - b[k + 2], b[k + 2] * 2, b[k + 2] * 2);
      });

      // Орнаменты: ближние крупнее и быстрее уходят при прокрутке.
      const pattern = patterns[still ? 0 : Math.floor(t * 10) % FRAMES];
      if (pattern) for (const p of pieces) {
        const R = p.r, span = H + R * 2.4;
        const raw = p.y * span - scrolled * (0.12 + 0.4 * p.z) - t * (3 + 7 * p.z);
        const x = p.x * W + Math.sin(t * 0.16 + p.a) * 16, y = (((raw % span) + span) % span) - R * 1.2;
        const mx = x - mouse.x, my = y - mouse.y, d = Math.hypot(mx, my) || 1;
        const k = Math.max(0, 1 - d / (R + 190));
        p.px += ((mx / d) * k * 38 - p.px) * 0.09; p.py += ((my / d) * k * 38 - p.py) * 0.09;
        p.glow += (k - p.glow) * 0.1;
        ctx.save();
        ctx.translate(x + p.px, y + p.py);
        ctx.rotate(p.a + t * p.spin + p.glow * 0.5);
        ctx.scale(R, R);
        pattern.setTransform(ctx.getTransform().inverse());
        ctx.fillStyle = pattern;
        ctx.globalAlpha = Math.min(1, (0.16 + 0.22 * p.z + 0.4 * p.glow) * strength);
        for (const q of p.s) ctx.fill(q.p);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    const setup = () => {
      W = canvas.clientWidth; H = canvas.clientHeight;
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      accent = getComputedStyle(canvas).getPropertyValue("--accent").trim() || accent;
      patterns = tiles(accent, cssFont(canvas, "--yg-mono", "monospace"), dpr)
        .map((c) => ctx.createPattern(c, "repeat")).filter((p): p is CanvasPattern => !!p);
      const small = W < 701, n = small ? 7 : 12;
      pieces = Array.from({ length: n }, (_, i) => {
        const z = hash(i + seed, 5), s = kinds[i % kinds.length];
        const size = small ? 24 + 44 * z : 38 + 88 * z;
        // по x — через шаг, чтобы орнаменты не сбивались в кучу
        return { s, z, x: ((i * 5 + seed) % n + 0.2 + hash(i + seed, 3) * 0.6) / n, y: hash(i + seed, 7), r: s === SPARK ? size * 0.38 : size, a: hash(i + seed, 17) * TAU, spin: (hash(i + seed, 19) - 0.5) * 0.24, px: 0, py: 0, glow: 0 };
      });
      draw(performance.now());
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 32) return;
      last = now;
      const t = now / 1000;
      if (t > auto) {
        // Сам по себе фон тоже живёт: раз в несколько секунд по нему идёт круг.
        if (auto) ripples.push({ x: Math.random() * W, y: Math.random() * H + canvas.getBoundingClientRect().top - zone.getBoundingClientRect().top, t });
        auto = t + 5 + Math.random() * 3;
      }
      draw(now);
    };
    const run = () => {
      cancelAnimationFrame(raf); raf = 0;
      if (!alive || !visible || document.hidden) return;
      if (motion.matches) draw(performance.now());
      else raf = requestAnimationFrame(loop);
    };

    const place = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, off: r.top - zone.getBoundingClientRect().top }; };
    const onMove = (e: PointerEvent) => { if (!visible || e.pointerType !== "mouse") return; const p = place(e); mouse.x = p.x; mouse.y = p.y; };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; };
    const onDown = (e: PointerEvent) => {
      if (!visible) return;
      const p = place(e);
      if (p.y < -200 || p.y > H + 200) return;
      ripples = ripples.slice(-3).concat({ x: p.x, y: p.y + p.off, t: performance.now() / 1000 });
    };

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    io.observe(zone);
    const ro = new ResizeObserver(setup);
    ro.observe(canvas);
    // Без анимаций кадр всё равно должен соответствовать месту на странице.
    const onScroll = () => { if (motion.matches && visible) draw(performance.now()); };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", run);
    motion.addEventListener("change", run);
    document.fonts?.ready.then(() => { if (alive) setup(); });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", run);
      motion.removeEventListener("change", run);
    };
  }, [theme, strength, seed]);

  return <div className={styles.sky} aria-hidden="true"><canvas ref={ref} /></div>;
}
