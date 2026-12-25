"use client";
/**
 * Капля под активной вкладкой. У неё две половины на пружинах: передняя
 * быстрая, задняя догоняет, между ними перешеек — кружок «перетекает», а не
 * едет. Рисуем один контур SVG: дешевле, чем размытие с порогом, и не мажет.
 */
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type Ref } from "react";

export interface NavLiquidApi { /** Тянем за пальцем (px от левого края бара); null — отпустили. */ drag: (x: number | null) => void }
const H = 66, R = 27, PAD = 6;

/** Контур капли: a и b — центры половин, w — ширина ячейки, lead — какая из половин ведёт. */
export function liquidPath(a: number, b: number, w: number, lead: "a" | "b" = "b"): string {
  const swap = a > b, l = swap ? b : a, r = swap ? a : b, d = r - l, cy = H / 2;
  const s = Math.min(1, d / (w * 1.2)), head = R * (1 - 0.08 * s), tail = R * (1 - 0.4 * s);
  const leadLeft = (lead === "a") !== swap, ra = leadLeft ? head : tail, rb = leadLeft ? tail : head;
  const e = Math.max(0, Math.min(w / 2 - 1, 33) - R), n = Math.min(ra, rb) * (1 - 0.66 * Math.min(1, d / (w * 1.7))), m = (l + r) / 2, k = d * 0.26;
  const f = (x: number) => x.toFixed(2);
  return `M${f(l)} ${f(cy - ra)}C${f(l + k)} ${f(cy - ra)} ${f(m - k)} ${f(cy - n)} ${f(m)} ${f(cy - n)}S${f(r - k)} ${f(cy - rb)} ${f(r)} ${f(cy - rb)}H${f(r + e)}A${f(rb)} ${f(rb)} 0 0 1 ${f(r + e)} ${f(cy + rb)}H${f(r)}C${f(r - k)} ${f(cy + rb)} ${f(m + k)} ${f(cy + n)} ${f(m)} ${f(cy + n)}S${f(l + k)} ${f(cy + ra)} ${f(l)} ${f(cy + ra)}H${f(l - e)}A${f(ra)} ${f(ra)} 0 0 1 ${f(l - e)} ${f(cy - ra)}Z`;
}

export default function NavLiquid({ index, count, calm, api }: { index: number; count: number; calm: boolean; api: Ref<NavLiquidApi> }) {
  const svg = useRef<SVGSVGElement>(null), path = useRef<SVGPathElement>(null);
  const st = useRef({ head: 0, tail: 0, vh: 0, vt: 0, to: 0, w: 0, raf: 0, last: 0, held: false });
  const index0 = useRef(index);
  const still = () => calm || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const draw = () => { const s = st.current; path.current?.setAttribute("d", liquidPath(s.tail, s.head, s.w)); };
  const jump = () => { const s = st.current; s.head = s.tail = s.to; s.vh = s.vt = 0; draw(); };
  const run = () => {
    const s = st.current;
    if (still()) { jump(); return; }
    if (s.raf) return;
    s.last = performance.now();
    const tick = (now: number) => {
      let dt = Math.min(0.05, (now - s.last) / 1000); s.last = now;
      while (dt > 0) {
        const h = Math.min(dt, 1 / 120); dt -= h;
        s.vh += ((s.to - s.head) * 460 - s.vh * 36) * h; s.head += s.vh * h;
        s.vt += ((s.head - s.tail) * 260 - s.vt * 29) * h; s.tail += s.vt * h;
      }
      const rest = Math.abs(s.to - s.head) < 0.2 && Math.abs(s.head - s.tail) < 0.2 && Math.abs(s.vh) < 4 && Math.abs(s.vt) < 4;
      if (rest) { s.raf = 0; jump(); return; }
      draw(); s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  };
  const center = (i: number) => PAD + st.current.w * (i + 0.5);

  useImperativeHandle(api, () => ({
    drag: (x) => {
      const s = st.current; s.held = x !== null;
      s.to = x === null ? center(index0.current) : Math.max(center(0), Math.min(center(count - 1), x)); run();
    },
  }));
  useLayoutEffect(() => {
    const el = svg.current, s = st.current; if (!el) return;
    const fit = () => { s.w = (el.clientWidth - PAD * 2) / count; if (!s.held) s.to = center(index0.current); jump(); };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(s.raf); s.raf = 0; };
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (index0.current === index) return;
    index0.current = index;
    if (!st.current.held) { st.current.to = center(index); run(); }
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  return <svg ref={svg} className="ym-nav-liquid" aria-hidden="true"><path ref={path} /></svg>;
}
