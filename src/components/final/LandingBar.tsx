"use client";

/**
 * Живая верхняя полоса: искра едет к текущему разделу, снизу растёт линия
 * прокрутки, по краю бежит луч, а над тёмными блоками полоса темнеет сама.
 */

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { reducedMotion, spotMove } from "../yg/fx";
import { Brand } from "./Brand";
import styles from "./micro-landing.module.css";

export default function LandingBar({ home, label, sections, children }: { home: string; label: string; sections: [string, string][]; children: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const spark = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(-1);
  const hrefs = sections.map(([href]) => href).join(" ");

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const box = bar.current;
      if (!box) return;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      line.current?.style.setProperty("transform", `scaleX(${room > 0 ? Math.min(1, window.scrollY / room) : 0})`);
      box.toggleAttribute("data-scrolled", window.scrollY > 12);
      const middle = box.getBoundingClientRect().top + box.offsetHeight / 2;
      const over = Array.from(document.querySelectorAll("[data-band]")).some((band) => {
        const r = band.getBoundingClientRect();
        return r.top <= middle && r.bottom > middle;
      });
      box.toggleAttribute("data-over", over);
      setActive(hrefs.split(" ").findLastIndex((href) => {
        const target = document.getElementById(href.slice(1));
        return !!target && target.getBoundingClientRect().top < window.innerHeight * 0.42;
      }));
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(read); };
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
  }, [hrefs]);

  // Искра под пунктом: двигается только transform, размер задаёт масштаб.
  useEffect(() => {
    const place = () => {
      const box = nav.current, mark = spark.current;
      if (!box || !mark) return;
      const link = box.querySelectorAll("a")[active];
      mark.style.opacity = link ? "1" : "0";
      if (link) mark.style.transform = `translateX(${link.offsetLeft + link.offsetWidth / 2}px)`;
    };
    place();
    const ro = new ResizeObserver(place);
    if (nav.current) ro.observe(nav.current);
    return () => ro.disconnect();
  }, [active, sections]);

  function go(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = event.currentTarget.hash, section = document.getElementById(hash.slice(1));
    if (!section) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(null, "", hash);
    section.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth" });
  }

  return <header className={styles.header}>
    <div ref={bar} className={styles.masthead} onMouseMove={spotMove}>
      <span className={styles.beam} aria-hidden="true" />
      <Brand label={home} />
      <nav ref={nav} className={styles.barNav} aria-label={label}>
        {sections.map(([href, title], index) => <a key={href} href={href} onClick={go} aria-current={index === active ? "location" : undefined}>{title}</a>)}
        <span ref={spark} className={styles.barSpark} aria-hidden="true"><i /></span>
      </nav>
      <div className={styles.headerActions}>{children}</div>
      <span className={styles.progress} aria-hidden="true"><span ref={line} /></span>
    </div>
  </header>;
}
