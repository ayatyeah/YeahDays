"use client";

/**
 * Живой текст лендинга. Для чтения с экрана и поиска строка остаётся обычной:
 * буквы заголовка скрыты от диктора, рядом лежит целый текст.
 */

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import { reducedMotion } from "../yg/fx";
import styles from "./micro-landing.module.css";

const GLYPHS = "@#%&*+=$";
const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** Заголовок по буквам: собирается при входе, тянется к курсору, по нему пробегают символы. */
export function LiveTitle({ id, lines }: { id: string; lines: string[] }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const key = lines.join("\n");

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    const letters = Array.from(el.querySelectorAll<HTMLElement>("[data-letter]"));
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => { const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
    let visible = true, raf = 0, next = 0;

    const flash = (letter: HTMLElement, times: number) => {
      if (!times) { delete letter.dataset.g; return; }
      letter.dataset.g = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      later(() => flash(letter, times - 1), 55);
    };
    const wave = () => {
      if (visible && !document.hidden) letters.forEach((l, i) => later(() => flash(l, 3), i * 32));
      next = window.setTimeout(wave, 7000);
    };
    next = window.setTimeout(wave, 2600);

    let point: { x: number; y: number } | null = null;
    const lean = () => {
      raf = 0;
      const boxes = letters.map((l) => l.offsetParent ? l.getBoundingClientRect() : null);
      letters.forEach((l, i) => {
        const b = boxes[i];
        const d = point && b ? Math.hypot(point.x - b.left - b.width / 2, point.y - b.top - b.height / 2) : 999;
        l.style.setProperty("--lift", Math.max(0, 1 - d / 170).toFixed(2));
      });
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(lean); };
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; point = { x: e.clientX, y: e.clientY }; ask(); };
    const leave = () => { point = null; ask(); };
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    io.observe(el);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(next); timers.forEach(clearTimeout); cancelAnimationFrame(raf); io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      for (const l of letters) { delete l.dataset.g; l.style.removeProperty("--lift"); }
    };
  }, [key]);

  // Сквозные номера букв: вторая строка собирается сразу вслед за первой.
  const starts = lines.map((_, n) => lines.slice(0, n).join("").length);
  return <h1 id={id} ref={ref}>
    <span className={styles.spoken}>{lines.join(" ")}</span>
    {lines.map((line, n) => {
      let at = starts[n];
      return <span key={n + line} className={styles.line} aria-hidden="true">
        {line.split(" ").map((word, w) => {
          const from = at;
          at += word.length;
          return <Fragment key={w}>{w > 0 && " "}<span className={styles.word}>
            {Array.from(word).map((ch, i) => <span key={i} className={styles.letter} data-letter style={order(from + i)}>{ch}</span>)}
          </span></Fragment>;
        })}
      </span>;
    })}
  </h1>;
}

/** Слова поднимаются по очереди, когда строка (или её data-reveal предок) появляется на экране. */
export function LiveWords({ text }: { text: string }) {
  return <>{text.split(" ").map((word, i) => <Fragment key={i}>{i > 0 && " "}<span className={styles.rise} style={order(i)}>{word}</span></Fragment>)}</>;
}

/**
 * Появление блоков с data-reveal. Прячем только то, что ещё ниже экрана, и
 * только скриптом: без JS и без анимаций страница видна целиком.
 */
export function useReveal() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion()) return;
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { (entry.target as HTMLElement).dataset.reveal = "in"; io.unobserve(entry.target); }
    }, { rootMargin: "0px 0px -12% 0px" });
    for (const item of el.querySelectorAll<HTMLElement>("[data-reveal]")) {
      if (item.getBoundingClientRect().top < window.innerHeight) continue;
      item.dataset.reveal = "wait";
      io.observe(item);
    }
    return () => {
      io.disconnect();
      for (const item of el.querySelectorAll<HTMLElement>('[data-reveal="wait"]')) item.dataset.reveal = "";
    };
  }, []);
  return root;
}
