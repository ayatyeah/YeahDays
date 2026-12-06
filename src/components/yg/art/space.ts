/**
 * Пространство экранов входа. Орнаменты разложены в глубину, слово YEAHGRIND
 * стоит в нём как объект; каждое окно (вход, регистрация, онбординг…) —
 * точка, к которой летит камера. Холст живёт в общем layout и не
 * пересоздаётся при переходах, поэтому фон никогда не «перезапускается».
 *
 * Производительность: один холст, ~30 кадров в секунду, фактура
 * перерисовывается ~12 раз в секунду, всё остальное — заливка Path2D.
 */

import { canvas2, clamp01, easeInOut, easeOut, hash, ornaments, type Shape } from "./ornaments";

export interface Vec { x: number; y: number; z: number }
export interface Space {
  /** перелёт камеры; warp — разгон и мягкая посадка (вход в приложение) */
  fly: (to: Vec, ms: number, warp?: boolean) => void;
  /** 1 — сцена видна, 0 — погашена (после прыжка в приложение) */
  dim: (v: number) => void;
  /** где камера сейчас (для передачи между полными загрузками страницы) */
  where: () => Vec;
  destroy: () => void;
}

const D = 4.2, NEAR = 0.2, WZ = 1.3;

export function createSpace(el: HTMLCanvasElement, o: { from: Vec; to: Vec; introMs: number; accent: () => string; mono: string; sans: string; reduce: boolean; foreground?: (ctx: CanvasRenderingContext2D, width: number, height: number, seconds: number) => void }): Space | null {
  const c2 = canvas2(el, o.mono);
  if (!c2) return null;
  const { ctx } = c2;
  const { CROSS, ROSETTE, WINGS, DAGGER, SPARK } = ornaments();
  const SH: Shape[] = [CROSS, ROSETTE, WINGS, DAGGER, SPARK, ROSETTE, SPARK, WINGS, DAGGER, SPARK];
  const mark = new Image();
  mark.src = "/logo-yg-original-blue-tight.png";
  const reduce = o.reduce;
  let mob = false, f = 1, cx = 0, cy = 0, XR = 5, YR = 3.3;
  let objs: { s: Shape; x: number; y: number; z: number; r: number; a: number; spin: number }[] = [];
  let stars: { x: number; y: number; z: number }[] = [];
  let word: { fs0: number; letters: [string, number][]; wy: number } | null = null;
  const cam: Vec = reduce ? { ...o.to } : { ...o.from };
  const par = { x: 0, y: 0 };
  let tw: { from: Vec; to: Vec; t0: number; dur: number; warp: boolean } | null = reduce ? null : { from: { ...o.from }, to: { ...o.to }, t0: performance.now() + 120, dur: o.introMs, warp: false };
  let dimT = 1, dim = 1;
  let mouse: { x: number; y: number } | null = null;

  const setup = () => {
    if (!c2.setup()) return;
    const { W, H } = c2;
    mob = W < 600; f = Math.min(W, H) * (mob ? 0.95 : 0.62); cx = W / 2; cy = H * 0.5;
    XR = mob ? 2.8 : 5; YR = mob ? 4.6 : 3.3;
    const n = mob ? 16 : 28;
    objs = Array.from({ length: n }, (_, i) => { const s = SH[i % SH.length]; return { s, x: (hash(i, 3) - 0.5) * XR, y: (hash(i, 7) - 0.5) * YR, z: ((i + hash(i, 5)) / n) * D, r: s === SPARK ? 0.05 + hash(i, 11) * 0.05 : 0.15 + hash(i, 13) * 0.17, a: hash(i, 17) * Math.PI * 2, spin: (hash(i, 19) - 0.5) * 0.22 }; });
    stars = Array.from({ length: mob ? 90 : 200 }, (_, i) => ({ x: (hash(i, 23) - 0.5) * XR * 1.3, y: (hash(i, 29) - 0.5) * YR * 1.3, z: hash(i, 31) * D }));
    // Слово стоит на глубине WZ: с начальной точки выглядит как прежний экран входа.
    const fs0 = mob ? W * 0.14 : Math.min(W * 0.12, 172), wcy0 = H * (mob ? 0.4 : 0.38);
    ctx.save(); ctx.font = "800 " + fs0 + "px " + o.sans;
    const total = ctx.measureText("YEAHGRIND").width; let lx = -total / 2; const letters: [string, number][] = [];
    for (const L of "YEAHGRIND") { letters.push([L, lx]); lx += ctx.measureText(L).width; }
    ctx.restore();
    word = { fs0, letters, wy: ((wcy0 - cy) * WZ) / f };
    el.parentElement?.style.setProperty("--yg-cta", Math.round(wcy0 + fs0 * 0.42 + (mob ? 28 : 36)) + "px");
  };
  setup();
  let alive = true;
  document.fonts?.ready.then(() => { if (alive) setup(); });
  window.addEventListener("resize", setup);
  const onMove = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; };
  window.addEventListener("pointermove", onMove);

  const wrap = (v: number, r: number) => (((v + r / 2) % r) + r) % r - r / 2;
  const t0 = performance.now();
  let ot = -1, last = { ...cam };

  const draw = (now: number) => {
    const { W, H } = c2;
    if (!W || !word) return;
    const t = (now - t0) / 1000, T = reduce ? 99 : t;
    const dt = ot < 0 ? 1 / 30 : Math.max(1 / 120, Math.min(0.1, t - ot)); ot = t;
    if (tw) {
      const u = now < tw.t0 ? 0 : clamp01((now - tw.t0) / tw.dur);
      const e = tw.warp ? (u < 0.82 ? Math.pow(u / 0.82, 2.3) * 0.94 : 0.94 + 0.06 * easeOut((u - 0.82) / 0.18)) : easeInOut(u);
      cam.x = tw.from.x + (tw.to.x - tw.from.x) * e; cam.y = tw.from.y + (tw.to.y - tw.from.y) * e; cam.z = tw.from.z + (tw.to.z - tw.from.z) * e;
      if (u >= 1) tw = null;
    }
    const vx = (cam.x - last.x) / dt, vy = (cam.y - last.y) / dt, vz = (cam.z - last.z) / dt;
    last = { ...cam };
    const kk = Math.min(1, dt * 2.5);
    par.x += ((mouse ? (mouse.x / W - 0.5) * 0.36 : 0) - par.x) * kk;
    par.y += ((mouse ? (mouse.y / H - 0.5) * 0.24 : 0) - par.y) * kk;
    dim += (dimT - dim) * Math.min(1, dt * 1.6);
    const ex = cam.x + par.x, ey = cam.y + par.y;
    const acc = o.accent();
    // Слово YEAHGRIND: вперёд — пролетаем сквозь него, назад — выплывает из-за спины.
    const zr = WZ - cam.z;
    const ws = zr > NEAR ? WZ / zr : 0, wk = zr > NEAR ? f / zr : 0;
    const wx = cx - ex * wk, wyS = cy + (word.wy - ey) * wk;
    const wa = zr > NEAR ? clamp01((zr - NEAR) / 0.55) * clamp01((4.5 - zr) / 1.5) * dim : 0;
    const half = word.fs0 * ws * 0.62;
    const markWidth = Math.min(160, W * 0.27, H * 0.16);
    const markHeight = markWidth * 712 / 955;
    const markTop = -word.fs0 * 0.55 - 12 - markHeight;
    c2.paint(reduce ? 3 : t, acc, "#EDEDEF", acc, mouse ? mouse.x : -9999, mouse ? mouse.y : -9999, wa > 0.01 ? [wyS + markTop * ws - 2, wyS + half + 8 * ws] : null, reduce);
    ctx.clearRect(0, 0, W, H);

    // 1. Звёзды-символы; на скорости тянутся штрихами по направлению полёта.
    ctx.font = "500 11px " + o.mono; ctx.textBaseline = "middle"; ctx.textAlign = "center";
    for (const s of stars) {
      const z = (((s.z - cam.z) % D) + D) % D + NEAR, rx = wrap(s.x - ex, XR * 1.3), ry = wrap(s.y - ey, YR * 1.3), k = f / z;
      const x = cx + rx * k, y = cy + ry * k;
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
      const al = clamp01((D - z) / 0.7) * clamp01((z - NEAR) / 0.2) * (0.1 + 0.55 * (1 - z / D)) * dim;
      if (al < 0.01) continue;
      ctx.fillStyle = "rgba(200,203,212," + al.toFixed(3) + ")";
      const sx = -vx * k + (rx * k * vz) / z, sy = -vy * k + (ry * k * vz) / z, sp = Math.hypot(sx, sy);
      const len = Math.min(10, sp * 0.012);
      if (len > 0.9) { const ux = sx / sp, uy = sy / sp; for (let j = 0; j < Math.ceil(len); j++) ctx.fillText(j ? "·" : "+", x - ux * j * 8, y - uy * j * 8); }
      else ctx.fillText(z < 1.1 ? "+" : ".", x, y);
    }
    ctx.textAlign = "start"; ctx.textBaseline = "top";

    const w = word;
    const letters = (m: CanvasRenderingContext2D, ox: number, oy: number, a: number) => {
      m.save(); m.translate(wx, wyS); m.scale(ws, ws);
      if (mark.complete && mark.naturalWidth) {
        m.globalAlpha = a;
        m.drawImage(mark, ox - markWidth / 2, oy + markTop, markWidth, markHeight);
      }
      m.font = "800 " + w.fs0 + "px " + o.sans; m.textBaseline = "middle";
      w.letters.forEach((L, i) => { const e = easeOut((T - 0.5 - i * 0.08) / 0.7); if (e <= 0) return; m.globalAlpha = e * a; m.fillText(L[0], L[1] + ox, oy + (1 - e) * 22); });
      m.restore();
    };

    // 2. Всё акцентной фактурой — одним проходом: орнаменты от дальних к ближним и тень слова.
    const list = objs.map((p) => ({ p, z: (((p.z - cam.z) % D) + D) % D + NEAR, rx: wrap(p.x - ex, XR), ry: wrap(p.y - ey, YR) })).sort((a, b) => b.z - a.z);
    c2.layer((m) => {
      for (const it of list) {
        const k = f / it.z, x = cx + it.rx * k, y = cy + it.ry * k, R = it.p.r * k;
        if (x + R < 0 || x - R > W || y + R < 0 || y - R > H) continue;
        // у центральной оси приглушены, чтобы не спорить с формой
        const q = Math.max(Math.abs(it.rx) / 0.55, Math.abs(it.ry) / 0.6), cf = 0.3 + 0.7 * clamp01((q - 0.5) / 0.6);
        m.globalAlpha = clamp01((D - it.z) / 0.9) * clamp01((it.z - NEAR) / 0.4) * (0.28 + 0.72 * (1 - it.z / D)) * cf * dim;
        c2.put(m, it.p.s, x, y, it.p.a + t * it.p.spin, R);
      }
      if (wa > 0.01) letters(m, 5, 6, 0.55 * wa);
    }, 1, "accent");

    // 3. Само слово — светлой фактурой.
    if (wa > 0.01) c2.layer((m) => letters(m, 0, 0, 1), wa, "light");
    o.foreground?.(ctx, W, H, reduce ? 0 : t);
  };

  let raf = 0, lastF = 0;
  const loop = (now: number) => { raf = requestAnimationFrame(loop); if (now - lastF < 1000 / 30) return; lastF = now; draw(now); };
  if (reduce) {
    // Без анимаций: кадр перерисовывается только когда что-то меняется.
    const redraw = () => { if (alive) draw(performance.now()); };
    redraw(); document.fonts?.ready.then(redraw); mark.decode().then(redraw).catch(() => {});
    return {
      fly: (to) => { Object.assign(cam, to); redraw(); },
      dim: (v) => { dimT = v; dim = v; redraw(); },
      where: () => ({ ...cam }),
      destroy: () => { alive = false; window.removeEventListener("resize", setup); window.removeEventListener("pointermove", onMove); },
    };
  }
  raf = requestAnimationFrame(loop);
  return {
    fly: (to, ms, warp) => { tw = { from: { ...cam }, to: { ...to }, t0: performance.now(), dur: ms, warp: !!warp }; },
    dim: (v) => { dimT = v; },
    where: () => ({ ...cam }),
    destroy: () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", setup); window.removeEventListener("pointermove", onMove); },
  };
}
