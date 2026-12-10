"use client";

import { useId, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import type { Locale } from "@/i18n/locale";
import { YgMark } from "../yg/Icon";
import { Icon } from "./Brand";
import styles from "./landing-nav.module.css";

const controls = {
  ru: { home: "Главная", close: "Закрыть меню", prev: "Предыдущий раздел", next: "Следующий раздел", open: "К разделу" },
  kk: { home: "Басты бет", close: "Мәзірді жабу", prev: "Алдыңғы бөлім", next: "Келесі бөлім", open: "Бөлімге өту" },
  en: { home: "Home", close: "Close menu", prev: "Previous section", next: "Next section", open: "Go to section" },
};

function pointerAngle(x: number, y: number, centerX: number, centerY: number) {
  return Math.atan2(y - centerY, x - centerX) * 180 / Math.PI;
}

export default function LandingNav({ locale, label, sections }: { locale: Locale; label: string; sections: [string, string][] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scrollTime = useRef(0);
  const press = useRef<{ pointerId: number; centerX: number; centerY: number; previous: number; degrees: number } | null>(null);
  const position = useRef(0);
  const [rotation, setRotation] = useState(0);
  const [visibleSection, setVisibleSection] = useState(0);
  const titleId = useId();
  const copy = controls[locale];
  const items = [["#top", copy.home], ...sections];
  const angleStep = 360 / items.length;
  const indexFor = (value: number) => ((value % items.length) + items.length) % items.length;
  const selected = indexFor(rotation);

  function openMenu() {
    const current = items.findLastIndex(([href]) => {
      const target = document.getElementById(href.slice(1));
      return target && target.getBoundingClientRect().top < window.innerHeight * .42;
    });
    const anchored = items.findIndex(([href]) => href === location.hash);
    const index = anchored >= 0 ? anchored : Math.max(0, current);
    setVisibleSection(index);
    position.current = index;
    setRotation(index);
    scrollTime.current = 0;
    dialog.current?.showModal();
  }

  function followSection(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = event.currentTarget.hash;
    const section = document.getElementById(hash.slice(1));
    if (!section) return;
    event.preventDefault();
    dialog.current?.close();
    if (location.hash !== hash) history.pushState(null, "", hash);
    section.scrollIntoView({ behavior: "instant" });
  }

  function move(direction: number) {
    if (!direction) return;
    const next = position.current + direction;
    const index = indexFor(next);
    position.current = next;
    setRotation(next);
    setVisibleSection(index);
    const hash = items[index][0];
    const section = document.getElementById(hash.slice(1));
    if (!section) return;
    if (location.hash !== hash) history.replaceState(null, "", hash);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth" });
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const dial = event.currentTarget;
    const bounds = dial.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    press.current = {
      pointerId: event.pointerId, centerX, centerY,
      previous: pointerAngle(event.clientX, event.clientY, centerX, centerY), degrees: 0,
    };
    dial.dataset.dragging = "true";
    dial.setPointerCapture(event.pointerId);
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const active = press.current;
    if (!active || active.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - active.centerX, event.clientY - active.centerY) < 14) return;
    const angle = pointerAngle(event.clientX, event.clientY, active.centerX, active.centerY);
    active.degrees += ((angle - active.previous + 540) % 360) - 180;
    active.previous = angle;
    event.currentTarget.style.setProperty("--drag-turn", `${active.degrees}deg`);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, commit: boolean) {
    const active = press.current;
    if (!active || active.pointerId !== event.pointerId) return;
    press.current = null;
    const dial = event.currentTarget;
    delete dial.dataset.dragging;
    dial.style.removeProperty("--drag-turn");
    if (commit) move(Math.sign(-active.degrees) * Math.round(Math.abs(active.degrees) / angleStep));
  }

  return <>
    <button className={styles.trigger} type="button" aria-label={label} aria-haspopup="dialog" onClick={openMenu}>
      <span aria-hidden="true" />
    </button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onKeyDown={event => {
        if (event.key === "ArrowDown" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowLeft") {
          event.preventDefault();
          move(event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1);
        }
      }}>
      <div className={styles.panel} onWheel={event => {
        if (press.current || !event.deltaY || event.ctrlKey || performance.now() - scrollTime.current < 240) return;
        scrollTime.current = performance.now();
        move(Math.sign(event.deltaY));
      }}>
        <header className={styles.head}>
          <h2 id={titleId}>{label}</h2>
          <button type="button" className={styles.close} aria-label={copy.close} onClick={() => dialog.current?.close()} />
        </header>
        <div className={styles.content}>
          <nav className={styles.links} aria-label={label}>
            {items.map(([href, title], index) =>
              <a key={href} href={href} data-selected={index === selected} aria-current={index === visibleSection ? "location" : undefined}
                onClick={followSection}>
                <span>{String(index + 1).padStart(2, "0")}</span>{title}<Icon name="arrow" size={16} />
              </a>
            )}
          </nav>
          <div className={styles.instrument}>
            <div className={styles.dial} aria-hidden="true"
              onPointerDown={startDrag}
              onPointerMove={drag}
              onPointerUp={event => endDrag(event, true)}
              onPointerCancel={event => endDrag(event, false)}
              onLostPointerCapture={event => endDrag(event, false)}>
              <div className={styles.rotor} style={{ "--turn": `${-rotation * angleStep}deg` } as CSSProperties}>
                {items.map(([href], index) => <span key={href} data-selected={index === selected}
                  style={{ "--position": `${index * angleStep}deg` } as CSSProperties}><i /></span>)}
              </div>
              <span className={styles.hub}><YgMark size={85} /></span>
            </div>
            <div className={styles.dialActions}>
              <button type="button" aria-label={copy.prev} onClick={() => move(-1)}><Icon name="arrow" size={17} /></button>
              <a href={items[selected][0]} onClick={followSection} aria-label={`${copy.open}: ${items[selected][1]}`}>
                <span aria-live="polite">{items[selected][1]}</span>
              </a>
              <button type="button" aria-label={copy.next} onClick={() => move(1)}><Icon name="arrow" size={17} /></button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  </>;
}
