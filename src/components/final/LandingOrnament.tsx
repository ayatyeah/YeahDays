"use client";

/**
 * Орнамент или венец из орнаментов. Рисуется на холсте один раз, а вращает
 * его CSS (transform), поэтому в покое он ничего не стоит.
 */

import { useEffect, useRef } from "react";
import { ornaments, type Ornaments, type Shape } from "../yg/art/ornaments";

type Kind = keyof Ornaments | "RING" | "BEADS";

export default function LandingOrnament({ kind, theme, className }: { kind: Kind; theme: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const draw = () => {
      const size = canvas.clientWidth;
      if (!size) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), o = ornaments();
      canvas.width = canvas.height = Math.round(size * dpr);
      ctx.setTransform((size * dpr) / 2, 0, 0, (size * dpr) / 2, (size * dpr) / 2, (size * dpr) / 2);
      ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).color;
      const put = (s: Shape, angle: number, dist: number, r: number) => {
        ctx.save(); ctx.rotate(angle); ctx.translate(0, -dist); ctx.scale(r, r);
        for (const q of s) ctx.fill(q.p);
        ctx.restore();
      };
      const circle = (r: number) => { ctx.lineWidth = 2 / size; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); };
      if (kind === "RING") {
        for (let i = 0; i < 12; i++) {
          put(o.WINGS, (i * Math.PI) / 6, 0.88, 0.105);
          put(o.SPARK, ((i + 0.5) * Math.PI) / 6, 0.885, 0.034);
        }
        circle(0.74);
      } else if (kind === "BEADS") {
        for (let i = 0; i < 24; i++) put(i % 2 ? o.SPARK : o.DAGGER, (i * Math.PI) / 12, 0.9, i % 2 ? 0.026 : 0.085);
        circle(0.985);
      } else put(o[kind], 0, 0, 0.97);
    };
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [kind, theme]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
