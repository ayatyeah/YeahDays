"use client";

import { useEffect, useRef } from "react";
import { cssFont } from "../yg/fx";

// Flat hero decor: the word YEAHGRIND fitted to the canvas width (measured
// with the real font, so it never crops) in a low strip at the bottom of the
// desktop hero, plus sparse "+" / "." symbols. No 3D crystal, no flying
// camera. On phones the word is not drawn at all — only the faint symbols —
// so the headline starts right below the header. Canvas updates at ~12 fps,
// stops when off-screen / hidden / unmounted; reduced motion = one static frame.
const WORD = "YEAHGRIND";

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

interface Spark { x: number; y: number; plus: boolean; accent: boolean; phase: number; alpha: number }

export default function LandingSpace() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let alive = true;
    let raf = 0;
    let last = 0;
    let visible = false;
    let W = 0;
    let H = 0;
    let sparks: Spark[] = [];

    const draw = (now: number) => {
      if (!alive || !W || !H) return;
      ctx.clearRect(0, 0, W, H);
      const mono = cssFont(canvas, "--yg-mono", "monospace");
      const accent = getComputedStyle(canvas).getPropertyValue("--accent").trim() || "#93a4ff";
      const t = now / 1000;
      ctx.font = "500 11px " + mono;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      for (const s of sparks) {
        const tw = motion.matches ? 1 : 0.72 + 0.28 * Math.sin(t * 1.4 + s.phase);
        ctx.globalAlpha = s.alpha * tw;
        ctx.fillStyle = s.accent ? accent : "#ededef";
        ctx.fillText(s.plus ? "+" : ".", s.x * W, s.y * H);
      }
      ctx.globalAlpha = 1;
      // Phone/tablet (single-column hero): no word strip, just the symbols.
      if (W <= 900) return;
      // Desktop: the word sits strictly below the hero content (buttons
      // included) with a >=24px gap. The content bottom is measured
      // against the canvas on every frame, so layout shifts (locale,
      // copy length) can't make the word overlap again. The word shrinks
      // to the strip between content and canvas bottom; if even a small
      // word doesn't fit there, it isn't drawn at all.
      const content = canvas.closest("section")?.querySelector("[data-hero-content]");
      if (!content) return;
      const canvasRect = canvas.getBoundingClientRect();
      const stripTop = content.getBoundingClientRect().bottom - canvasRect.top + 24;
      const strip = H - stripTop;
      if (strip < 28) return;
      const sans = cssFont(canvas, "--yg-sans", "system-ui, sans-serif");
      // Measure with the same baseline the word is drawn with: the sparks above
      // leave textBaseline at "middle", which skews ascent/descent.
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.font = "800 100px " + sans;
      const textWidth = ctx.measureText(WORD).width || 1;
      let fs = Math.min((W * 0.94) / textWidth * 100, 120);
      if (fs <= 0) return;
      const glyphBox = (size: number) => {
        ctx.font = "800 " + size + "px " + sans;
        const m = ctx.measureText(WORD);
        return { ascent: m.actualBoundingBoxAscent || size * 0.72, descent: m.actualBoundingBoxDescent || 0 };
      };
      let box = glyphBox(fs);
      if (box.ascent + box.descent > strip) {
        fs = Math.floor((fs * strip) / (box.ascent + box.descent));
        if (fs < 24) return;
        box = glyphBox(fs);
        if (box.ascent + box.descent > strip) return;
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const baseline = stripTop + (strip - (box.ascent + box.descent)) / 2 + box.ascent;
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.18;
      ctx.fillText(WORD, W / 2 + 3, baseline + 4);
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = "#ededef";
      ctx.fillText(WORD, W / 2, baseline);
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      if (!W || !H) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = W < 761 ? 36 : 64;
      sparks = Array.from({ length: count }, (_, i) => ({
        x: hash(i + 1), y: hash(i + 101), plus: hash(i + 201) > 0.45,
        accent: hash(i + 301) > 0.6, phase: hash(i + 401) * Math.PI * 2,
        alpha: 0.05 + hash(i + 501) * 0.16,
      }));
      draw(performance.now());
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!alive || !visible || document.hidden || motion.matches) return;
      if (now - last < 83) return; // texture/frame ~12 fps, under the 30 fps cap
      last = now;
      draw(now);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) draw(performance.now());
    });
    observer.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const onMotion = () => draw(performance.now());
    const onVisibility = () => { if (!document.hidden) draw(performance.now()); };
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", onVisibility);
    document.fonts?.ready.then(() => { if (alive) resize(); });
    resize();
    raf = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      ro.disconnect();
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" />;
}
