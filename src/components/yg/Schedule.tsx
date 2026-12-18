"use client";
import { useCopy } from "@/i18n/useCopy";
import { buildingOf } from "@/lib/yg/buildings";

import { useEffect, useRef, useState } from "react";
import { useYgStore } from "@/store/useYgStore";
import { COURSES } from "@/lib/yg/data";
import { isLms, isTeams, kindEn, nowLine, pairCount, roomText, type Block } from "@/lib/yg/schedule";
import { DAYS, DAYS_FULL, MON, clock, fmt, pairs, pad } from "@/lib/yg/time";
import { HolArt, spotMove } from "./fx";
import { Icon } from "./Icon";
import { NextClassCard, SoonDeadlinesCard } from "./Side";
import { useWeek, useYg, type Week } from "./state";

const H0 = 480, PX = 90 / 60;

function useClassView(w: Week) {
  const dimLms = useYgStore((s) => s.prefs.dimLms);
  return (b: Block, d: number) => {
    const C = COURSES[b.c];
    const today = d === w.today;
    const isNow = today && w.nowMin >= b.s && w.nowMin < b.e;
    const isPast = today && w.nowMin >= b.e;
    const onl = isTeams(b.room) ? "teams" : isLms(b.room) && dimLms ? "lms" : "";
    return {
      C, isNow, cls: [isNow ? "now" : isPast ? "past" : "", onl].join(" ").trim(),
      pct: Math.max(2, Math.round(((w.nowMin - b.s) / (b.e - b.s)) * 100)),
      room: roomText(b.room), teams: isTeams(b.room), lms: isLms(b.room),
    };
  };
}

function dur(m: number) {
  const h = Math.floor(m / 60), r = m % 60;
  return h ? `${h} ч${r ? ` ${r} мин` : ""}` : `${r} мин`;
}

function Room({ teams, lms, room }: { teams: boolean; lms: boolean; room: string }) {
  return <span className="yg-rm">{teams && <i className="yg-live" />}{lms && <Icon name="laptop" />}{!teams && !lms && room && <Icon name="map-pin" />}<span>{room}</span></span>;
}

function useNow(w: Week) {
  const line = nowLine(w.today, w.nowMin, (d) => w.blocks(d), w.holOf);
  return line;
}

/** Дни с окнами и парами: в режиме «День» каждая пара своей карточкой. */
function dayItems(w: Week, d: number, gaps: boolean) {
  const list = w.blocks(d, true);
  const out: ({ gap: true; key: string; txt: string } | { gap: false; key: string; b: Block; i: number })[] = [];
  list.forEach((b, i) => {
    const pv = list[i - 1];
    if (i && gaps && b.s - pv.e >= 30) out.push({ gap: true, key: "g" + b.s, txt: `окно ${fmt(b.s - pv.e)} · ${clock(pv.e)}–${clock(b.s)}` });
    out.push({ gap: false, key: "c" + b.s, b, i: out.length });
  });
  return out;
}

function holidayCard(w: Week, d: number) {
  const h = w.holOf(d)!;
  let nx: { d: number; b: Block } | null = null;
  for (let d2 = d + 1; d2 < 6 && !nx; d2++) { const bl = w.blocks(d2); if (bl.length) nx = { d: d2, b: bl[0] }; }
  return {
    h, sub: d === w.today ? "Сегодня пар нет" : "Пар нет, отдыхай",
    next: nx ? `Следующая пара: ${COURSES[nx.b.c].short} · ${DAYS_FULL[nx.d].toLowerCase()}, ${clock(nx.b.s)}` : "Следующие пары на следующей неделе",
  };
}

export default function Schedule() {
  const { isMob } = useYg();
  return isMob ? <MobileSchedule /> : <DesktopSchedule />;
}

/* ================= Десктоп ================= */

function DesktopSchedule() {
  const ygT = useCopy();
  const w = useWeek();
  const { openClass, loading } = useYg();
  const defMode = useYgStore((s) => s.defMode);
  const gaps = useYgStore((s) => s.prefs.gaps);
  const [mode, setMode] = useState<"day" | "week" | null>(null);
  const m = mode ?? defMode;
  const startDay = w.today <= 5 ? w.today : 0;
  const [selDay, setSelDay] = useState(startDay);
  const view = useClassView(w);
  const now = useNow(w);
  const d0 = w.dateOf(0), d5 = w.dateOf(5);
  const range = `${d0.getDate()}${d0.getMonth() !== d5.getMonth() ? " " + MON[d0.getMonth()] : ""} – ${d5.getDate()} ${MON[d5.getMonth()]}`;
  const wkHol0 = w.holOf(0);
  const wkHol = wkHol0 && [1, 2, 3, 4, 5].every((d) => w.holOf(d) === wkHol0) ? wkHol0 : null;
  const nextMon = w.dateOf(7);

  if (loading) return <div className="yg-page"><Skeleton /></div>;
  return <div className="yg-page">
    <div className="yg-sh yg-bf" style={{ ["--d" as string]: "0s" }}>
      <div><h1>{ygT("Расписание")}</h1><p>{range}</p></div>
      <div className="yg-tabsrow">
        <div className="yg-seg">
          <span className="yg-seg-ind" style={{ transform: `translateX(${m === "day" ? "0px" : "96px"})` }} />
          <button onClick={() => setMode("day")} aria-pressed={m === "day"}>{ygT("День")}</button>
          <button onClick={() => setMode("week")} aria-pressed={m !== "day"}>{ygT("Неделя")}</button>
        </div>
      </div>
    </div>

    <NowRow line={now} onOpen={() => { if (now.holiday) { setMode("day"); setSelDay(w.today); } else if (now.target) openClass(now.target[0], now.target[1]); }} />

    {m !== "day" && wkHol && (
      <div className={`yg-holbig yg-holbig-wide yg-hol-${wkHol.key} yg-bf`} style={{ ["--d" as string]: ".14s" }}>
        <HolArt k={wkHol.key} big />
        <div className="yg-holbig-in"><span className="yg-holbig-ic"><Icon name={wkHol.ic} fill /></span><h2>{wkHol.name}</h2><p>{ygT("Всю неделю пар нет")}</p><small>{ygT("Пары снова с понедельника,")}{" "}{nextMon.getDate()} {MON[nextMon.getMonth()]}</small></div>
      </div>
    )}

    {m !== "day" && !wkHol && <WeekGrid w={w} gaps={gaps} view={view} openClass={openClass} />}

    {m === "day" && (
      <div className="yg-layout">
        <div className="yg-layout-main">
      <div className="yg-days yg-bf" style={{ ["--d" as string]: ".12s" }}>
        {DAYS.map((label, d) => {
          const h = w.holOf(d);
          return (
            <button key={d} className={"yg-dchip" + (d === w.today ? " today" : "") + (h ? " hol" : "")} onClick={() => setSelDay(d)} aria-pressed={d === selDay} style={{ ["--hc" as string]: h ? h.hc : "transparent" }}>
              <span>{label}</span><b>{w.dateOf(d).getDate()}</b>{h && <Icon className="yg-dchip-ic" name={h.ic} fill />}
            </button>
          );
        })}
      </div>
      {w.holOf(selDay) && (() => { const hc = holidayCard(w, selDay); return (
        <div className={`yg-holbig yg-hol-${hc.h.key} yg-bf`} style={{ ["--d" as string]: ".18s" }}>
          <HolArt k={hc.h.key} big />
          <div className="yg-holbig-in"><span className="yg-holbig-ic"><Icon name={hc.h.ic} fill /></span><h2>{hc.h.name}</h2><p>{hc.sub}</p><small>{hc.next}</small></div>
        </div>
      ); })()}
      <div className="yg-dl">
        {dayItems(w, selDay, gaps).map((it) => it.gap
          ? <div key={it.key} className="yg-dl-gap yg-bf">{it.txt}</div>
          : (() => { const v = view(it.b, selDay); return (
            <div key={it.key} className="yg-dl-row" style={{ ["--d" as string]: (0.16 + it.i * 0.05).toFixed(2) + "s" }}>
              <div className="yg-dl-t">{clock(it.b.s)}<small>{clock(it.b.e)}</small></div>
              <button className={"yg-dl-c " + v.cls} onClick={() => openClass(selDay, it.b.s)} style={{ ["--c" as string]: v.C.color }}>
                <span className="yg-pair-head"><span className="yg-pair-code">{v.C.code}</span><b>{v.C.name}</b></span><Room teams={v.teams} lms={v.lms} room={v.room} /><small>{kindEn(it.b.kind)}</small>
              </button>
            </div>
          ); })())}
        {!w.blocks(selDay).length && !w.holOf(selDay) && <div className="ym-empty yg-day-empty"><Icon name="coffee" /><b>{ygT("Пар нет")}</b><span>{ygT("Свободный день — можно заняться дедлайнами")}</span></div>}
      </div>
        </div>
        <aside className="yg-side">
          <NextClassCard />
          <SoonDeadlinesCard />
        </aside>
      </div>
    )}
  </div>;
}

function NowRow({ line, onOpen }: { line: ReturnType<typeof nowLine>; onOpen: () => void }) {
  const ygT = useCopy();
  return (
    <div className="yg-now yg-bf" style={{ ["--d" as string]: ".08s", ["--hc" as string]: line.holiday?.hc ?? "transparent" }}>
      <button className="yg-now-main" onClick={onOpen}>
        {line.holiday ? <Icon className="yg-now-ic" name={line.holiday.ic} fill /> : <span className={"yg-dot" + (line.kind === "class" ? "" : " idle")} />}
        <span className="yg-now-k">{line.k}</span>
        <span className="yg-now-t">{line.t}</span>
        <span className="yg-now-m">{line.m}</span>
      </button>
      {line.pct !== null && <span className="yg-prog"><i><b style={{ width: line.pct + "%" }} /></i><span>{line.left}</span></span>}
      {line.next && <span className="yg-next">{ygT("Дальше")}{" "}<b>{line.next}</b></span>}
    </div>
  );
}

function WeekGrid({ w, gaps, view, openClass }: { w: Week; gaps: boolean; view: ReturnType<typeof useClassView>; openClass: (d: number, s: number) => void }) {
  const ygT = useCopy();
  const ref = useRef<HTMLDivElement>(null);
  const nowTop = Math.round((w.nowMin - H0) * PX);
  const inRange = w.nowMin >= H0 && w.nowMin <= 1200;
  useEffect(() => { const el = ref.current; if (el) requestAnimationFrame(() => { el.scrollTop = Math.max(0, nowTop - 160); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const hours = Array.from({ length: 13 }, (_, i) => 8 + i);
  const todayHol = w.today <= 5 ? w.holOf(w.today) : null;
  return (
    <div className="yg-wk yg-bf" style={{ ["--d" as string]: ".14s" }} ref={ref}>
      <div className="yg-wk-in">
        <div className="yg-wk-corner" />
        {DAYS.map((label, d) => {
          const h = w.holOf(d), n = pairCount(w.blocks(d));
          return (
            <div key={label} className={"yg-wk-hd" + (d === w.today ? " today" : "") + (h ? " hol" : "")} style={{ ["--hc" as string]: h ? h.hc : "transparent" }}>
              <span>{label}</span><b>{w.dateOf(d).getDate()}</b>{h && <Icon className="yg-wk-hic" name={h.ic} fill />}<small>{h ? "" : n ? pairs(n) : ""}</small>
            </div>
          );
        })}
        <div className="yg-gut">
          {hours.map((h) => <span key={h} style={{ top: Math.round((h * 60 - H0) * PX) }}>{pad(h)}:00</span>)}
          {inRange && !todayHol && w.today <= 5 && <span className="yg-nowlbl" style={{ top: nowTop }}>{clock(w.nowMin)}</span>}
        </div>
        {DAYS.map((label, d) => {
          const bl = w.blocks(d), h = w.holOf(d), isToday = d === w.today;
          return (
            <div key={label} className={"yg-col" + (isToday ? " today" : "") + (h ? " hol" : "")}>
              {isToday && gaps && bl.slice(0, -1).map((b, i) => {
                const gp = bl[i + 1].s - b.e;
                return gp >= 30 ? <div key={"g" + i} className="yg-gap2" style={{ top: Math.round((b.e - H0) * PX) + 2, height: Math.round(gp * PX) - 4 }}>{ygT("окно")}{" "}{fmt(gp)}</div> : null;
              })}
              {bl.map((b, i) => {
                const v = view(b, d);
                return (
                  <button key={b.s} className={"yg-blk2 " + v.cls} onClick={() => openClass(d, b.s)} onMouseMove={spotMove}
                    style={{ top: Math.round((b.s - H0) * PX) + 2, height: Math.round((b.e - b.s) * PX) - 4, ["--c" as string]: v.C.color, ["--d" as string]: (0.18 + d * 0.04 + i * 0.03).toFixed(2) + "s" }}>
                    <span className="yg-pair-head"><span className="yg-pair-code">{v.C.code}</span><b>{v.C.short}</b></span>
                    <Room teams={v.teams} lms={v.lms} room={v.room} />
                    <small>{kindEn(b.kind)}</small>
                    {v.isNow && <span className="yg-bar"><i style={{ width: v.pct + "%" }} /></span>}
                  </button>
                );
              })}
              {h && <div className={`yg-hol yg-hol-${h.key}`}><HolArt k={h.key} /><div className="yg-hol-in"><span className="yg-hol-ic"><Icon name={h.ic} fill /></span><b>{h.name}</b><span>{ygT("Пар нет")}</span></div></div>}
              {!bl.length && !h && <div className="yg-free">{ygT("Свободный день")}</div>}
              {isToday && inRange && !h && <div className="yg-nowline" style={{ top: nowTop }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="yg-skd">
      <i className="ym-sk" style={{ width: 220, height: 28, borderRadius: 9 }} />
      <i className="ym-sk" style={{ width: 160 }} />
      <i className="ym-sk" style={{ height: 52, borderRadius: 14, marginTop: 12 }} />
      {[1, 2, 3, 4, 5].map((k) => <div key={k} className="ym-sk-row"><i className="ym-sk" style={{ width: 44, height: 36 }} /><div style={{ flex: 1 }}><i className="ym-sk" style={{ width: "46%" }} /><i className="ym-sk" style={{ width: "28%" }} /></div></div>)}
    </div>
  );
}

/* ================= Телефон ================= */

const vib = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* вибрации нет */ } };

/**
 * Полоса дат, как нижняя навигация: зажми дату (или сразу веди пальцем вбок),
 * плашка едет за пальцем, отпусти — откроется этот день. Палец далеко вверх
 * или вниз — отмена.
 */
function useDayScrub(day: number, pick: (d: number) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const dayRef = useRef(day), pickRef = useRef(pick);
  useEffect(() => { dayRef.current = day; pickRef.current = pick; });
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const N = 6;
    let s: { id: number; x0: number; y0: number; i: number; on: boolean; out: boolean; t?: number } | null = null;
    let suppress = 0;
    const ind = () => box.querySelector<HTMLElement>(".ym-chip-ind")!;
    const chips = () => box.querySelectorAll<HTMLElement>(".ym-chip");
    const geo = () => { const r = box.getBoundingClientRect(); return { r, w: (r.width - 8 - 4 * (N - 1)) / N }; };
    const hover = (i: number) => { if (!s || s.i === i) return; s.i = i; chips().forEach((c, j) => c.classList.toggle("hov", j === i)); vib(6); };
    const move = (x: number) => {
      const { r, w } = geo();
      const px = Math.max(0, Math.min((w + 4) * (N - 1), x - r.left - 4 - w / 2));
      ind().style.transform = `translateX(${px.toFixed(1)}px)`;
      hover(Math.max(0, Math.min(N - 1, Math.floor((x - r.left - 4) / (w + 4)))));
    };
    const start = (x: number) => { if (!s) return; s.on = true; box.classList.add("scrub"); ind().style.transition = "none"; try { box.setPointerCapture(s.id); } catch { /* ignore */ } vib(12); move(x); };
    const end = (cancel: boolean) => {
      if (!s) return; clearTimeout(s.t);
      const was = s.on, i = s.i, out = s.out; s = null;
      if (!was) return;
      suppress = performance.now();
      box.classList.remove("scrub", "out"); chips().forEach((c) => c.classList.remove("hov"));
      const el = ind();
      // плашка доезжает до выбранного дня пружиной (как обычное нажатие)
      requestAnimationFrame(() => { el.style.transition = ""; el.style.transform = ""; });
      if (!cancel && !out && i >= 0 && i !== dayRef.current) pickRef.current(i);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const x = e.clientX;
      s = { id: e.pointerId, x0: e.clientX, y0: e.clientY, i: -1, on: false, out: false };
      s.t = window.setTimeout(() => { if (s && !s.on) start(x); }, 260);
    };
    const mv = (e: PointerEvent) => {
      if (!s || e.pointerId !== s.id) return;
      const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
      if (!s.on) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { clearTimeout(s.t); start(e.clientX); }
        else if (Math.abs(dy) > 14) { clearTimeout(s.t); s = null; }
        return;
      }
      e.stopPropagation();
      const out = Math.abs(dy) > 70;
      if (out !== s.out) { s.out = out; box.classList.toggle("out", out); if (!out) vib(6); }
      move(e.clientX);
    };
    const up = () => end(false), cancel = () => end(true);
    const click = (e: Event) => { if (suppress && performance.now() - suppress < 350) { e.stopPropagation(); e.preventDefault(); } };
    const menu = (e: Event) => e.preventDefault();
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", mv);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", cancel);
    box.addEventListener("click", click, true);
    box.addEventListener("contextmenu", menu);
    return () => {
      clearTimeout(s?.t);
      box.removeEventListener("pointerdown", down); box.removeEventListener("pointermove", mv);
      box.removeEventListener("pointerup", up); box.removeEventListener("pointercancel", cancel);
      box.removeEventListener("click", click, true); box.removeEventListener("contextmenu", menu);
    };
  }, []);
  return ref;
}

export function MobileSchedule() {
  const ygT = useCopy();
  const w = useWeek();
  const { openClass, loading, zones } = useYg();
  const gaps = useYgStore((s) => s.prefs.gaps);
  const view = useClassView(w);
  const startDay = w.today <= 5 ? w.today : 0;
  const [sel, setSel] = useState({ d: startDay, dir: "", n: 0 });
  const pick = (d: number) => setSel((s) => (d === s.d ? s : { d, dir: d > s.d ? "r" : "l", n: s.n + 1 }));
  zones.current.day = { prev: sel.d > 0 ? () => pick(sel.d - 1) : null, next: sel.d < 5 ? () => pick(sel.d + 1) : null };
  // повторное нажатие на вкладку возвращает к сегодня
  useEffect(() => {
    const f = (e: Event) => { if ((e as CustomEvent).detail === "/schedule") pick(startDay); };
    window.addEventListener("yg-retap", f);
    return () => window.removeEventListener("yg-retap", f);
  });
  const chipsRef = useDayScrub(sel.d, pick);
  const d = sel.d;
  const date = w.dateOf(d);
  const isToday = d === w.today;
  const bl = w.blocks(d);
  const title = isToday ? ygT("Сегодня") : DAYS_FULL[d];
  const sub = (isToday ? DAYS[d] + ", " : "") + `${date.getDate()} ${MON[date.getMonth()]} · ` + (w.holOf(d) ? ygT("выходной") : bl.length ? pairs(pairCount(bl)) : ygT("пар нет"));
  const items = dayItems(w, d, gaps);
  const hol = w.holOf(d);
  return <>
    <header className="ym-hd">
      <div><h1>{title}</h1><p>{sub}</p></div>
    </header>
    <div className="ym-chips" ref={chipsRef} style={{ ["--di" as string]: d }}>
      <span className="ym-chip-ind" aria-hidden="true" />
      {DAYS.map((label, i) => {
        const h = w.holOf(i);
        return (
          <button key={i} className={"ym-chip" + (i === w.today ? " today" : "") + (h ? " hol" : "")} onClick={() => pick(i)} aria-pressed={i === d} style={{ ["--hc" as string]: h ? h.hc : "transparent" }}>
            <span>{label}</span><b>{w.dateOf(i).getDate()}</b>{h && <Icon className="ym-chip-hol" name={h.ic} fill />}
          </button>
        );
      })}
    </div>
    {loading ? (
      <div className="ym-sk-wrap">
        {[1, 2, 3, 4].map((k) => <div key={k} className="ym-sk-cl"><div><i className="ym-sk" style={{ width: 40 }} /><i className="ym-sk" style={{ width: 30 }} /></div><div className="ym-sk ym-sk-card"><i className="ym-sk2" style={{ width: "70%" }} /><i className="ym-sk2" style={{ width: "42%" }} /><i className="ym-sk2" style={{ width: "26%" }} /></div></div>)}
      </div>
    ) : (
      <div className="ym-fade">
        <div key={sel.n} className={"ym-day" + (sel.dir ? ` in-${sel.dir}${sel.n % 2}` : "")} data-swipe="day">
          {hol && (() => { const hc = holidayCard(w, d); return (
            <div className={`ym-hol yg-hol-${hol.key}`}><HolArt k={hol.key} big />
              <div className="ym-hol-in"><span className="yg-holbig-ic"><Icon name={hol.ic} fill /></span><h2>{hol.name}</h2><p>{hc.sub}</p><small>{hc.next}</small></div></div>
          ); })()}
          {items.map((it) => it.gap
            ? <div key={it.key} className="ym-gap"><span>{it.txt}</span></div>
            : (() => { const v = view(it.b, d); return (
              <div key={it.key} className="ym-cl" style={{ ["--i" as string]: it.i }}>
                <div className="ym-cl-t"><b>{clock(it.b.s)}</b><small>{clock(it.b.e)}</small></div>
                <button className={"ym-card " + v.cls + (kindEn(it.b.kind) === "Practice" ? " prac" : " lec") + (v.teams || v.lms ? " onl" : " off")} onClick={() => openClass(d, it.b.s)} data-lp={`${d}:${it.b.s}`} style={{ ["--c" as string]: v.C.color }}>
                  <span className="ym-c2-top"><span className="ym-c2-where">{buildingOf(it.b.room)?.label ?? (v.teams || v.lms ? ygT("Онлайн") : "")}</span><small className="ym-c2-kind">{kindEn(it.b.kind) === "Practice" ? ygT("Практика") : ygT("Лекция")}</small></span>
                  <b className="ym-c2-name">{v.C.name}</b>
                  <span className="ym-c2-room"><Room teams={v.teams} lms={v.lms} room={v.room} /></span>
                  {v.isNow ? <span className="ym-c2-prog"><span className="ym-c2-bar"><i style={{ width: v.pct + "%" }} /></span><span className="ym-c2-m"><span>{clock(it.b.s)}</span><span>{ygT("осталось")}{" "}{dur(it.b.e - w.nowMin)}</span><span>{clock(it.b.e)}</span></span></span>
                    : isToday && w.nowMin < it.b.s ? <span className="ym-c2-note">{ygT("через")}{" "}{dur(it.b.s - w.nowMin)}</span>
                    : isToday && w.nowMin >= it.b.e ? <span className="ym-c2-note">{ygT("прошла")}</span> : null}
                </button>
              </div>
            ); })())}
          {!bl.length && !hol && <div className="ym-empty"><Icon name="coffee" /><b>{ygT("Пар нет")}</b><span>{ygT("Свободный день")}</span></div>}
        </div>
      </div>
    )}
  </>;
}
