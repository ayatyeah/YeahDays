/**
 * Общая основа всех ASCII-сцен: казахские орнаменты ою-өрнек как Path2D
 * и «живая фактура» из символов, которой они заливаются.
 *
 * Орнаменты (единичные координаты, y вниз):
 *  CROSS   — крест с парами рогов (қошқар мүйіз);
 *  ROSETTE — цветок из четырёх «сердечек»;
 *  WINGS   — крылатый мотив;
 *  DAGGER  — кинжал с завитками;
 *  SPARK   — восьмиконечная искра.
 */

type Pt = [number, number];
export type Shape = { p: Path2D }[];
export interface Ornaments { CROSS: Shape; ROSETTE: Shape; WINGS: Shape; DAGGER: Shape; SPARK: Shape }

export const hash = (c: number, r: number) => (((c * 73856093) ^ (r * 19349663)) >>> 0) % 997 / 997;
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

let cache: Ornaments | null = null;

/** Геометрия строится один раз на страницу. */
export function ornaments(): Ornaments {
  if (cache) return cache;
  const PI = Math.PI, TAU = PI * 2;
  const spiral = (cx: number, cy: number, r0: number, a0: number, sweep: number, decay: number, n: number) => { const P: Pt[] = []; for (let i = 0; i <= n; i++) { const s = (sweep * i) / n; const r = r0 * Math.exp(-decay * Math.abs(s)); P.push([cx + r * Math.cos(a0 + s), cy + r * Math.sin(a0 + s)]); } return P; };
  const ribbon = (P: Pt[], wf: (u: number) => number) => { const L: Pt[] = [], R: Pt[] = []; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const w = wf(i / (P.length - 1)) / 2; L.push([P[i][0] - ty * w, P[i][1] + tx * w]); R.push([P[i][0] + ty * w, P[i][1] - tx * w]); } return L.concat(R.reverse()); };
  const taper = (w0: number, w1: number) => (u: number) => w0 + (w1 - w0) * u;
  const mirror = (P: Pt[]) => P.map((q) => [-q[0], q[1]] as Pt);
  const rot = (P: Pt[], a: number) => { const c = Math.cos(a), s = Math.sin(a); return P.map((q) => [q[0] * c - q[1] * s, q[0] * s + q[1] * c] as Pt); };
  const circle = (cx: number, cy: number, r: number, n: number) => { const P: Pt[] = []; for (let i = 0; i < n; i++) P.push([cx + r * Math.cos((TAU * i) / n), cy + r * Math.sin((TAU * i) / n)]); return P; };
  const path = (polys: Pt[][]) => { const p = new Path2D(); for (const P of polys) { p.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) p.lineTo(P[i][0], P[i][1]); p.closePath(); } return p; };
  const parts = (polys: Pt[][]): Shape => polys.map((P) => ({ p: path([P]) }));
  const curl = (cx: number, cy: number, r0: number, a0: number, sweep: number, w0: number, w1: number) => { const sp = spiral(cx, cy, r0, a0, sweep, 0.2, 56); const e = sp[sp.length - 1]; return [ribbon(sp, taper(w0, w1)), circle(e[0], e[1], w1 * 0.6, 18)]; };
  const both = (polys: Pt[][]) => polys.concat(polys.map(mirror));
  const horns = (base: number, len: number, r0: number, w: number) => {
    const top = base - len;
    return [ribbon([[0, base], [0, top]], taper(w * 1.1, w)), [[0, top + 0.02], [w * 0.55, top - r0 * 0.5], [0, top - r0 * 1.45], [-w * 0.55, top - r0 * 0.5]] as Pt[]]
      .concat(both(curl(r0, top, r0, PI, 1.75 * PI, w, w * 0.75)));
  };
  const CROSS = (() => {
    const out: Pt[][] = [[[0, -0.26], [0.26, 0], [0, 0.26], [-0.26, 0]]];
    const arm: Pt[] = [[0, -1], [0.1, -0.6], [0.05, -0.2], [-0.05, -0.2], [-0.1, -0.6]];
    const h = horns(-0.18, 0.14, 0.15, 0.085);
    for (let k = 0; k < 4; k++) { out.push(rot(arm, (k * PI) / 2)); for (const P of h) out.push(rot(P, PI / 4 + (k * PI) / 2)); }
    return parts(out);
  })();
  const ROSETTE = (() => {
    const out: Pt[][] = [circle(0, 0, 0.16, 28)];
    const h = horns(-0.15, 0.3, 0.14, 0.09);
    for (let k = 0; k < 4; k++) { for (const P of h) out.push(rot(P, (k * PI) / 2)); out.push(rot([[0, -0.18], [0.05, -0.36], [0, -0.55], [-0.05, -0.36]], PI / 4 + (k * PI) / 2)); }
    return parts(out);
  })();
  const WINGS = (() => {
    const out: Pt[][] = [[[0, -1], [0.12, -0.52], [0, -0.16], [-0.12, -0.52]], [[0, -0.18], [0.1, 0.02], [0, 0.22], [-0.1, 0.02]]];
    return parts(out.concat(both(curl(0.48, -0.02, 0.48, PI, 1.6 * PI, 0.17, 0.12)), both(curl(0.16, 0.2, 0.16, PI, -1.55 * PI, 0.08, 0.06))));
  })();
  const DAGGER = (() => {
    const out: Pt[][] = [
      [[0, 1], [0.075, -0.1], [0.045, -0.36], [-0.045, -0.36], [-0.075, -0.1]],
      [[0, -1], [0.07, -0.76], [0.035, -0.5], [-0.035, -0.5], [-0.07, -0.76]],
      [[0, -0.58], [0.1, -0.45], [0, -0.32], [-0.1, -0.45]],
    ];
    return parts(out.concat(both(curl(0.2, -0.47, 0.17, PI, 1.75 * PI, 0.1, 0.075)), both(curl(0.15, -0.2, 0.11, PI, -1.6 * PI, 0.07, 0.05))));
  })();
  const SPARK = (() => { const P: Pt[] = []; for (let i = 0; i < 8; i++) { const a = -PI / 2 + (i * PI) / 4, r = i % 2 ? 0.2 : 1; P.push([r * Math.cos(a), r * Math.sin(a)]); } return parts([P]); })();
  cache = { CROSS, ROSETTE, WINGS, DAGGER, SPARK };
  return cache;
}

/**
 * Холст сцены: размеры, маска-слой и две живые фактуры (акцентная и светлая).
 * Силуэт рисуется белым в маску, фактура проявляется только внутри него.
 */
export interface Canvas2 {
  W: number; H: number; dpr: number;
  ctx: CanvasRenderingContext2D;
  /** пересчитать размеры (resize, загрузка шрифтов) */
  setup: () => boolean;
  /**
   * Обновить фактуры. Вызывается каждый кадр и перерисовывает лишь полосу строк
   * (каждая строка обновляется ~12 раз в секунду): работа размазана по кадрам,
   * без всплесков. light — строки светлой фактуры (где сейчас слово); null — не нужна.
   * all — перерисовать всё сразу (первый кадр, режим без анимаций).
   */
  paint: (t: number, base: string, wordBase: string, glintA: string, mx: number, my: number, light: [number, number] | null, all?: boolean) => void;
  /** слой: fn рисует силуэты в маску m, затем фактура → основной холст */
  layer: (fn: (m: CanvasRenderingContext2D) => void, alpha: number, tex: "accent" | "light", bands?: { y: number; h: number; dx: number }[]) => void;
  put: (m: CanvasRenderingContext2D, s: Shape, x: number, y: number, a: number, r: number) => void;
}

export function canvas2(el: HTMLCanvasElement, mono: string): Canvas2 | null {
  const ctx = el.getContext("2d");
  if (!ctx) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const TEX_FONT = "600 9px " + mono, TH = 10, SET = "@#%&*+@#$%";
  let mc: HTMLCanvasElement | null = null, m: CanvasRenderingContext2D | null = null;
  let texA: HTMLCanvasElement | null = null, texL: HTMLCanvasElement | null = null;
  // строк за кадр: при 60 кадрах каждая строка обновляется ~12 раз в секунду
  const SLICES = 5;
  let curA = 0, curL = 0, fresh = true;
  let tcw = 5.4, tCols = 0, tRows = 0, seed = new Float32Array(0);
  const api: Canvas2 = {
    W: 0, H: 0, dpr, ctx,
    setup() {
      api.W = el.clientWidth; api.H = el.clientHeight;
      if (!api.W || !api.H) return false;
      el.width = Math.round(api.W * dpr); el.height = Math.round(api.H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mc = document.createElement("canvas"); mc.width = el.width; mc.height = el.height; m = mc.getContext("2d");
      texA = document.createElement("canvas"); texA.width = el.width; texA.height = el.height;
      texL = document.createElement("canvas"); texL.width = el.width; texL.height = el.height;
      ctx.save(); ctx.font = TEX_FONT; tcw = ctx.measureText("M").width || 5.4; ctx.restore();
      tCols = Math.ceil(api.W / tcw); tRows = Math.ceil(api.H / TH);
      seed = new Float32Array(tCols * tRows);
      for (let r = 0; r < tRows; r++) for (let c = 0; c < tCols; c++) seed[r * tCols + c] = hash(c * 3 + 1, r * 5 + 2);
      curA = 0; curL = 0; fresh = true;
      return !!m;
    },
    paint(t, base, wordBase, glintA, mx, my, light, all) {
      if (!texA || !texL || !tRows) return;
      const near = mx > -999;
      /** строки [r0, r1) одной фактуры: очистить полосу, подложка, символы */
      const rows = (cv: HTMLCanvasElement, col: string, glint: string, under: number, tt: number, r0: number, r1: number) => {
        if (r1 <= r0) return;
        const x = cv.getContext("2d")!;
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
        x.clearRect(0, Math.floor(r0 * TH * dpr), cv.width, Math.ceil((r1 - r0) * TH * dpr) + 1);
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        x.globalAlpha = under; x.fillStyle = col; x.fillRect(0, r0 * TH, api.W, (r1 - r0) * TH);
        x.font = TEX_FONT; x.textBaseline = "top";
        for (let r = r0; r < r1; r++) {
          let sN = "", sG = "", hasG = false;
          const py = r * TH;
          for (let c = 0; c < tCols; c++) {
            const h0 = seed[r * tCols + c];
            let ph = h0 * 10 + tt * 1.6;
            if (near) { const dx = c * tcw - mx, dy = py - my; if (dx * dx + dy * dy < 16900) ph += tt * 11 + h0 * 40; }
            const chr = SET[Math.floor(ph) % SET.length];
            if (Math.sin(c * 0.11 + r * 0.23 - tt * 2.1 + h0 * 0.6) > 0.9) { sG += chr; sN += " "; hasG = true; } else { sN += chr; sG += " "; }
          }
          x.globalAlpha = 0.82; x.fillStyle = col; x.fillText(sN, 0, py);
          if (hasG) { x.globalAlpha = 0.95; x.fillStyle = glint; x.fillText(sG, 0, py); }
        }
      };
      const step = Math.ceil(tRows / SLICES);
      if (all || fresh) {
        rows(texA, base, "#FFFFFF", 0.22, t, 0, tRows);
        rows(texL, wordBase, glintA, 0.12, t + 7, 0, tRows);
        fresh = false;
        return;
      }
      rows(texA, base, "#FFFFFF", 0.22, t, curA, Math.min(tRows, curA + step));
      curA = curA + step >= tRows ? 0 : curA + step;
      // Светлая фактура нужна только под словом: рисуем лишь его строки.
      if (light) {
        const l0 = Math.max(0, Math.floor(light[0] / TH)), l1 = Math.min(tRows, Math.ceil(light[1] / TH) + 1);
        if (l1 > l0) {
          const lstep = Math.max(1, Math.ceil((l1 - l0) / SLICES));
          if (curL < l0 || curL >= l1) curL = l0;
          rows(texL, wordBase, glintA, 0.12, t + 7, curL, Math.min(l1, curL + lstep));
          curL = curL + lstep >= l1 ? l0 : curL + lstep;
        }
      }
    },
    layer(fn, alpha, tex, bands) {
      if (!m || !mc) return;
      const src = tex === "accent" ? texA : texL;
      if (!src) return;
      m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = "source-over"; m.clearRect(0, 0, mc.width, mc.height);
      m.setTransform(dpr, 0, 0, dpr, 0, 0); m.fillStyle = "#fff"; m.globalAlpha = 1; fn(m); m.globalAlpha = 1;
      m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = "source-in"; m.drawImage(src, 0, 0); m.globalCompositeOperation = "source-over";
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha;
      if (bands) for (const b of bands) ctx.drawImage(mc, 0, b.y * dpr, mc.width, b.h * dpr, b.dx * dpr, b.y * dpr, mc.width, b.h * dpr);
      else ctx.drawImage(mc, 0, 0);
      ctx.restore();
    },
    put(mm, s, x, y, a, r) { mm.save(); mm.translate(x, y); mm.rotate(a); mm.scale(r, r); for (const q of s) mm.fill(q.p); mm.restore(); },
  };
  return api;
}
