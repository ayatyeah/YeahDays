"use client";
/** План этажа: тянуть, приближать щипком или колесом, нажать на кабинет. Камера — viewBox, без перерисовки React. */
import { memo, useCallback, useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { useCopy } from "@/i18n/useCopy";
import { ENTRIES, LIFTS, STAIRS, type Campus, type Leg, type Pt, type Room } from "@/lib/yg/campus/route";
import s from "./map.module.css";

export interface MapApi { fit: () => void; zoom: (k: number) => void }
type Box = { x: number; y: number; w: number };
const str = (p: Pt[]) => p.map((v) => v.join(",")).join(" ");
const many = (l: Pt[][], cls: string) => l.map((p, i) => <polyline key={cls + i} className={cls} points={str(p)} />);
/** «C1.3.370L» → «370L»: блок и так подписан крупно. */
const short = (r: Room, say: (t: string) => string) => (r.name ? say(r.name) : r.id.split(".").pop());
const BLOCKS: [string, number, number][] = [["C1.1", 118, 82], ["C1.2", 462, 32], ["C1.3", 806, 82]];

/** Скруглить углы пути: линия читается как дорожка, а не как ломаная. */
export function smooth(p: Pt[], r = 7): string {
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]], u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, u / 2, v / 2);
    const at = (q: Pt, l: number) => [b[0] + ((q[0] - b[0]) * k) / l, b[1] + ((q[1] - b[1]) * k) / l].map((n) => n.toFixed(1)).join(" ");
    d += `L${at(a, u || 1)}Q${b[0]} ${b[1]} ${at(c, v || 1)}`;
  }
  return p.length > 1 ? d + `L${p[p.length - 1]}` : d;
}

const Floor = memo(function Floor({ c, floor }: { c: Campus; floor: number }) {
  const f = c.floors[floor - 1], ygT = useCopy();
  return <>
    <polygon className={s.floor} points={str(c.outline)} />
    {many(f.hole, s.hole)}{many(f.shaft, s.hole)}{many(f.tech, s.tech)}{many(f.exit, s.tech)}{many(f.wc, s.tech)}{many(f.desk, s.desk)}{many(f.gym, s.gym)}{many(f.blank, s.blank)}{many(f.walls, s.wall)}
    {f.rooms.map((r) => <g key={r.id} data-room={r.id} className={s.room}>{r.parts.map((p, i) => <polyline key={i} points={str(p)} />)}</g>)}
    <g className={s.names}>{f.rooms.map((r) => <text key={r.id} x={r.at[0]} y={r.at[1]} className={r.name ? s.big : undefined}>{short(r, ygT)}</text>)}</g>
    <g className={s.marks}>
      {STAIRS.map((p) => <g key={"s" + p[0]} transform={`translate(${p[0]} ${p[1] - 9})`}><rect x="-6" y="-6" width="12" height="12" rx="3.5" /><path d="M-3.4 3.2v-2h2.2v-2h2.2v-2h2.4" /></g>)}
      {LIFTS.map((p) => <g key={"l" + p[0]} transform={`translate(${p[0]} ${p[1]})`}><rect x="-6" y="-6" width="12" height="12" rx="3.5" /><path d="M-2.6-.9 0-3.4 2.6-.9M-2.6.9 0 3.4 2.6.9" /></g>)}
      {floor === 1 && ENTRIES.map((e) => <g key={e.id} data-entry={e.id} className={s.entry} transform={`translate(${e.at[0]} ${e.at[1] + (e.at[1] > 200 ? 13 : -13)})`}><rect x="-7" y="-7" width="14" height="14" rx="7" /><path d={e.at[1] > 200 ? "M0 3.4v-6.8M-2.8-.6 0-3.4l2.8 2.8" : "M0-3.4v6.8M-2.8.6 0 3.4 2.8.6"} /></g>)}
    </g>
    {BLOCKS.map(([n, x, y]) => <text key={n} className={s.block} x={x} y={y}>{n}</text>)}
  </>;
});

export default function MapView({ c, floor, leg, target, startId, next, onPick, api, label }: {
  c: Campus; floor: number; leg: Leg | null; target: Room | null; startId: string | null;
  /** Подпись там, где путь уходит на другой этаж. */
  next: string | null; onPick: (id: string) => void; api: Ref<MapApi>; label: string;
}) {
  const ygT = useCopy(), svg = useRef<SVGSVGElement>(null), box = useRef<Box>({ x: 0, y: 0, w: c.w }), raf = useRef(0);
  const ratio = () => { const r = svg.current!.getBoundingClientRect(); return { r, k: r.height / Math.max(1, r.width) }; };
  const put = useCallback((b: Box) => {
    const el = svg.current; if (!el) return; const { r, k } = ratio();
    const w = Math.max(90, Math.min(Math.max(c.w, c.h / k) * 1.12, b.w)), h = w * k;
    const hold = (v: number, size: number, all: number) => (size >= all ? (all - size) / 2 : Math.max(-size * 0.35, Math.min(all - size * 0.65, v)));
    box.current = { x: hold(b.x, w, c.w), y: hold(b.y, h, c.h), w };
    el.setAttribute("viewBox", `${box.current.x} ${box.current.y} ${w} ${h}`);
    // Номера мельче 7 px не прочитать — прячем, пока не приблизят.
    const px = r.width / w; el.dataset.far = String(px < 1); el.style.setProperty("--px", String(1 / px));
  }, [c]);
  const glide = useCallback((to: Box, ms = 420) => {
    cancelAnimationFrame(raf.current); const from = { ...box.current }, t0 = performance.now();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { put(to); return; }
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms), e = 1 - (1 - p) ** 3; put({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e }); if (p < 1) raf.current = requestAnimationFrame(tick); };
    raf.current = requestAnimationFrame(tick);
  }, [put]);
  /** Весь путь этажа в кадр; без пути — весь этаж. */
  const fit = useCallback((ms?: number) => {
    if (!svg.current) return; const { k } = ratio(); let x0 = 0, y0 = 0, x1 = c.w, y1 = c.h;
    const p = leg?.path ?? (target ? target.parts.flat() : null);
    if (p) { const xs = p.map((v) => v[0]), ys = p.map((v) => v[1]); x0 = Math.min(...xs) - 34; x1 = Math.max(...xs) + 34; y0 = Math.min(...ys) - 40; y1 = Math.max(...ys) + 34; }
    // Справа поверх плана стоят кнопки этажей — путь вписываем в оставшееся место.
    const { r } = ratio(), side = p ? 58 / r.width : 0, w = Math.max((x1 - x0) / (1 - side), (y1 - y0) / k, p ? 170 : 0);
    glide({ x: (x0 + x1 - w * (1 - side)) / 2, y: (y0 + y1 - w * k) / 2, w }, ms);
  }, [c, leg, target, glide]);
  const zoomAt = useCallback((q: number, cx?: number, cy?: number, soft = false) => {
    const { r, k } = ratio(), b = box.current, u = cx === undefined ? 0.5 : (cx - r.left) / r.width, v = cy === undefined ? 0.5 : (cy - r.top) / r.height, w = Math.max(90, Math.min(c.w * 1.5, b.w / q));
    const to = { x: b.x + (b.w - w) * u, y: b.y + (b.w - w) * k * v, w }; if (soft) glide(to, 240); else put(to);
  }, [c, put, glide]);
  useImperativeHandle(api, () => ({ fit: () => fit(), zoom: (q) => zoomAt(q, undefined, undefined, true) }), [fit, zoomAt]);
  useEffect(() => { fit(); }, [fit, floor]);
  useEffect(() => {
    const el = svg.current!; put(box.current);
    const ro = new ResizeObserver(() => put(box.current)); ro.observe(el);
    const wheel = (e: WheelEvent) => { e.preventDefault(); cancelAnimationFrame(raf.current); zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX, e.clientY); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener("wheel", wheel); cancelAnimationFrame(raf.current); };
  }, [put, zoomAt]);

  const fingers = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0), lastTap = useRef(0);
  const down = (e: React.PointerEvent) => { if (e.button) return; cancelAnimationFrame(raf.current); if (!fingers.current.size) moved.current = 0; fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const move = (e: React.PointerEvent) => {
    const f = fingers.current, was = f.get(e.pointerId); if (!was) return;
    const { r } = ratio(), all = [...f.values()], b = box.current, unit = b.w / r.width;
    moved.current += Math.hypot(e.clientX - was.x, e.clientY - was.y); if (moved.current > 6) svg.current!.setPointerCapture(e.pointerId);
    if (f.size === 1) put({ ...b, x: b.x - (e.clientX - was.x) * unit, y: b.y - (e.clientY - was.y) * unit });
    else if (f.size === 2) {
      const o = all.find((v) => v !== was)!, d0 = Math.hypot(was.x - o.x, was.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      put({ ...b, x: b.x - ((e.clientX - was.x) / 2) * unit, y: b.y - ((e.clientY - was.y) / 2) * unit }); if (d0 > 8) zoomAt(d1 / d0, (e.clientX + o.x) / 2, (e.clientY + o.y) / 2);
    }
    f.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const up = (e: React.PointerEvent) => {
    if (!fingers.current.delete(e.pointerId) || e.type === "pointercancel" || moved.current > 8 || fingers.current.size) return;
    if (e.timeStamp - lastTap.current < 280) { lastTap.current = 0; zoomAt(2, e.clientX, e.clientY, true); return; }
    lastTap.current = e.timeStamp;
    const id = (e.target as Element).closest<SVGGElement>("[data-room]")?.dataset.room; if (id) onPick(id);
  };
  const end = leg?.path[leg.path.length - 1], start = leg?.path[0], here = leg ? c.floors[floor - 1].rooms.some((r) => r === target) : false;
  return <svg ref={svg} className={s.svg} data-noswipe data-no-i18n role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <Floor c={c} floor={floor} />
    {target && c.floors[floor - 1].rooms.includes(target) && <g className={s.target}>{target.parts.map((p, i) => <polyline key={i} points={str(p)} />)}<text x={target.at[0]} y={target.at[1]} className={target.name ? s.big : undefined}>{short(target, ygT)}</text></g>}
    {leg && <g key={floor + str(leg.path)} className={s.way}>
      <path className={s.halo} d={smooth(leg.path)} /><path className={s.line} pathLength={1} d={smooth(leg.path)} /><path className={s.flow} d={smooth(leg.path)} />
      {start && <circle className={s.start} cx={start[0]} cy={start[1]} data-id={startId ?? undefined} />}
      {end && (here ? <circle className={s.end} cx={end[0]} cy={end[1]} /> : next && <g className={s.next} transform={`translate(${end[0]} ${end[1]})`}><g><rect x="-34" y="-31" width="68" height="21" rx="10.5" /><text y="-20.2">{next}</text></g></g>)}
    </g>}
  </svg>;
}
