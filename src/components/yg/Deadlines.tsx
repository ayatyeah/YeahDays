"use client";
import { useCopy } from "@/i18n/useCopy";

import { haptic } from "@/lib/haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { MON, W7, clock, fmtLong, isoDay } from "@/lib/yg/time";
import { useTicker } from "./fx";
import { Icon } from "./Icon";
import { dayWord } from "./YgFrame";
import { useDeadlines, useWeek, useYg, type DeadlineRow } from "./state";

type Tab = "todo" | "done" | "over";
const TABS: Tab[] = ["todo", "done", "over"];
const EMPTY: Record<Tab, [string, string]> = {
  todo: ["Всё сделано", "Новых дедлайнов нет, можно отдохнуть"],
  done: ["Пока ничего не сдано", "Отмечай сделанное кружком или свайпом вправо"],
  over: ["Просроченных нет", "Так держать"],
};

const plainNum = (n: number) => String(n);

/** Моно-цифра счётчика с плавной сменой значения (useTicker). */
function TickNum({ value }: { value: number }) {
  const setEl = useTicker(value, plainNum);
  return <span ref={setEl}>{value}</span>;
}

export default function Deadlines() {
  const ygT = useCopy();
  const { isMob, now, loading, zones, dlAct } = useYg();
  const w = useWeek();
  const { list, toggle } = useDeadlines();
  const [tab, setTab] = useState<{ k: Tab; dir: string; n: number }>({ k: "todo", dir: "", n: 0 });
  const [pend, setPend] = useState<Record<string, true>>({});
  const waiting = useRef(new Map<string, { timer: number; commit: () => void }>());
  // Ушли со страницы, пока кнопка доигрывала анимацию, — отметку всё равно сохраняем.
  useEffect(() => {
    const queue = waiting.current;
    return () => { for (const x of queue.values()) { clearTimeout(x.timer); x.commit(); } queue.clear(); };
  }, []);

  const ti = TABS.indexOf(tab.k);
  const pick = (k: Tab) => { const j = TABS.indexOf(k); if (j !== ti) setTab((t) => ({ k, dir: j > ti ? "r" : "l", n: t.n + 1 })); };
  zones.current.dl = { prev: ti > 0 ? () => pick(TABS[ti - 1]) : null, next: ti < 2 ? () => pick(TABS[ti + 1]) : null };

  const active = list.filter((x) => !x.done);
  const todo = active.filter((x) => x.rel >= 0).sort((a, b) => a.rel - b.rel);
  const over = active.filter((x) => x.rel < 0).sort((a, b) => a.rel - b.rel);
  const done = list.filter((x) => x.done).sort((a, b) => b.due.getTime() - a.due.getTime());
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayOff = (x: DeadlineRow) => Math.round((new Date(x.due.getFullYear(), x.due.getMonth(), x.due.getDate()).getTime() - today0) / 86_400_000);
  // Начало следующего понедельника: воскресные сроки ещё входят в эту неделю.
  const weekEnd = w.dateOf(7).getTime();
  const groups = (tab.k === "todo"
    ? [[ygT("СЕГОДНЯ"), "var(--acc)", todo.filter((x) => dayOff(x) === 0)], [ygT("ЭТА НЕДЕЛЯ"), "var(--y-ink, #EDEDEF)", todo.filter((x) => dayOff(x) > 0 && x.due.getTime() < weekEnd)], [ygT("ПОЗЖЕ"), "var(--y-muted, #A1A1AA)", todo.filter((x) => dayOff(x) > 0 && x.due.getTime() >= weekEnd)]]
    : tab.k === "done" ? [[ygT("СДЕЛАНО"), "#86EFAC", done]] : [[ygT("ПРОСРОЧЕНО"), "#FFB86B", over]]
  ).filter((g) => (g[2] as DeadlineRow[]).length) as [string, string, DeadlineRow[]][];

  const flip = (x: DeadlineRow) => {
    if (pend[x.id]) return;
    if (x.done) { haptic(); toggle(x); return; }
    // Сначала проигрываем анимацию кнопки, потом переносим дедлайн в «Сделано».
    haptic("success");
    setPend((p) => ({ ...p, [x.id]: true }));
    const commit = () => toggle(x);
    const timer = window.setTimeout(() => { waiting.current.delete(x.id); commit(); setPend((p) => { const n = { ...p }; delete n[x.id]; return n; }); }, 950);
    waiting.current.set(x.id, { timer, commit });
  };
  for (const x of list) dlAct.current[x.id] = () => toggle(x);

  const row = (x: DeadlineRow) => {
    const p = !!pend[x.id];
    const urg = !x.done && x.rel >= 0 && x.rel < 1440, ov = !x.done && x.rel < 0;
    return {
      cls: [p ? "pend" : "", x.done ? "done" : ov ? "over" : urg ? "urg" : ""].join(" ").trim(),
      btn: (x.done || p ? "on" : "") + (p ? " pop" : ""),
      countdown: x.done ? ygT("сдано") : ov ? ygT("просрочено ") + fmtLong(-x.rel) : ygT("через ") + fmtLong(x.rel),
      due: dayWord(x.due, now) + ", " + clock(x.due.getHours() * 60 + x.due.getMinutes()),
      label: (x.done ? ygT("Вернуть в активные: ") : ygT("Отметить сделанным: ")) + x.title,
    };
  };
  const doneBtn = (x: DeadlineRow, r: ReturnType<typeof row>) => (
    <button className={"yg-done " + r.btn} onClick={() => flip(x)} aria-pressed={x.done} aria-label={r.label}>
      <span className="yg-done-sh" /><span className="yg-done-ring"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
      <span className="yg-done-burst" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <i key={i} style={{ ["--i" as string]: i }} />)}</span>
    </button>
  );
  const tabs = ([["todo", ygT("Назначено"), todo.length], ["done", ygT("Сделано"), done.length], ["over", ygT("Просрочено"), over.length]] as [Tab, string, number][]);
  const sub = `${active.length} активных · ${over.length} просрочено`;
  const paneCls = tab.dir ? `in-${tab.dir}${tab.n % 2}` : "";
  const empty = !groups.length && !loading;
  const noLms = !list.length && !loading;
  const emptyTitle = noLms && tab.k === "todo" ? ygT("Пока нет заданий") : EMPTY[tab.k][0];

  const todayN = todo.filter((x) => dayOff(x) === 0).length;
  const weekN = todo.filter((x) => dayOff(x) > 0 && x.due.getTime() < weekEnd).length;
  const laterN = todo.filter((x) => dayOff(x) > 0 && x.due.getTime() >= weekEnd).length;
  const overN = over.length;
  const dueByDay = new Map<string, string[]>();
  for (const x of [...todo, ...over]) {
    const key = isoDay(x.due);
    const cols = dueByDay.get(key) ?? [];
    if (!cols.includes(x.color)) cols.push(x.color);
    dueByDay.set(key, cols);
  }
  const scrollToDate = (iso: string) => {
    const el = document.querySelector(`[data-due="${iso}"]`);
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
  };
  const onCalDay = (iso: string) => {
    if (document.querySelector(`[data-due="${iso}"]`)) { scrollToDate(iso); return; }
    const dayItems = [...todo, ...over].filter((x) => isoDay(x.due) === iso);
    if (!dayItems.length) return;
    pick(dayItems.some((x) => x.rel < 0) ? "over" : "todo");
    window.setTimeout(() => scrollToDate(iso), 80);
  };
  const MONTHS_NOM = [ygT("Январь"), ygT("Февраль"), ygT("Март"), ygT("Апрель"), ygT("Май"), ygT("Июнь"), ygT("Июль"), ygT("Август"), ygT("Сентябрь"), ygT("Октябрь"), ygT("Ноябрь"), ygT("Декабрь")];
  const calCells: ReactNode[] = (() => {
    const y = now.getFullYear(), mo = now.getMonth();
    const lead = (new Date(y, mo, 1).getDay() + 6) % 7;
    const days = new Date(y, mo + 1, 0).getDate();
    const cells: ReactNode[] = [];
    for (let i = 0; i < lead; i++) cells.push(<span key={"b" + i} className="yg-cal-day blank" aria-hidden="true" />);
    for (let d = 1; d <= days; d++) {
      const iso = isoDay(new Date(y, mo, d));
      const cols = dueByDay.get(iso);
      const isToday = d === now.getDate();
      const inner = <><span>{d}</span>{cols && <span className="yg-cal-dots" aria-hidden="true">{cols.slice(0, 4).map((c, i) => <i key={i} style={{ ["--c" as string]: c }} />)}</span>}</>;
      cells.push(
        cols
          ? <button key={d} type="button" className={"yg-cal-day" + (isToday ? " today" : "")} onClick={() => onCalDay(iso)} aria-label={`${d} ${MON[mo]} — дедлайны`}>{inner}</button>
          : <span key={d} className={"yg-cal-day" + (isToday ? " today" : "")}>{inner}</span>,
      );
    }
    return cells;
  })();
  const sidePanel = <>
    <section className="yg-side-card" aria-label={ygT("Сводка")}>
      <div className="yg-side-head"><span className="yg-side-k">{ygT("Сводка")}</span></div>
      <div className="yg-side-counts">
        <div><span className="n"><TickNum value={todayN} /></span><span className="l">{ygT("Сегодня")}</span></div>
        <div><span className="n"><TickNum value={weekN} /></span><span className="l">{ygT("Эта неделя")}</span></div>
        <div><span className="n"><TickNum value={laterN} /></span><span className="l">{ygT("Позже")}</span></div>
        <div className={overN ? "over" : ""}><span className="n"><TickNum value={overN} /></span><span className="l">{ygT("Просрочено")}</span></div>
      </div>
    </section>
    <section className="yg-side-card" aria-label={ygT("Календарь дедлайнов")}>
      <div className="yg-cal-title">{MONTHS_NOM[now.getMonth()]} {now.getFullYear()}</div>
      <div className="yg-cal-dow" aria-hidden="true">{W7.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="yg-cal-grid">{calCells}</div>
    </section>
  </>;

  if (isMob) return <>
    <header className="ym-hd"><div><h1>{ygT("Дедлайны")}</h1><p>{sub}</p></div></header>
    <div className="ym-tabs3" style={{ ["--ti" as string]: ti }} role="tablist">
      <span className="ym-tabs3-ind" aria-hidden="true" />
      {tabs.map(([k, l, n]) => <button key={k} role="tab" className={k === "over" && n ? "warn" : ""} aria-selected={k === tab.k} onClick={() => pick(k)}>{l}<i>{n}</i></button>)}
    </div>
    {loading ? (
      <div className="ym-sk-wrap"><div className="ym-sk-list">{[1, 2, 3, 4, 5].map((k) => <div key={k} className="ym-sk-row"><i className="ym-sk" style={{ width: 3, height: 34 }} /><div style={{ flex: 1 }}><i className="ym-sk" style={{ width: "62%" }} /><i className="ym-sk" style={{ width: "38%" }} /></div><i className="ym-sk" style={{ width: 64, height: 20 }} /><i className="ym-sk" style={{ width: 26, height: 26, borderRadius: "50%" }} /></div>)}</div></div>
    ) : (
      <div key={tab.n} className={"ym-fade ym-dlpane " + paneCls} data-swipe="dl">
        {groups.map(([title, color, items]) => (
          <section key={title} className="ym-dlsec"><h2 style={{ color }}>{title} <span>{items.length}</span></h2>
            <div className="ym-dlg">{items.map((x) => { const r = row(x); return (
              <div key={x.id} className={"ym-dl-row " + r.cls} data-id={x.id}>
                <div className="ym-dl-bg"><Icon name={x.done ? "arrow-counter-clockwise" : "check-circle"} fill={!x.done} /><span>{x.done ? ygT("Вернуть") : ygT("Сделано")}</span></div>
                <div className="ym-dl-fg" style={{ ["--c" as string]: x.color }}>
                  <span className="yg-dlr-bar" />
                  <div className="ym-dl-main"><b>{x.title}</b><span>{x.courseLabel}</span><span className="ym-dl-when"><span className="yg-dlr-pill"><i /><span>{r.countdown}</span></span><small>{r.due}</small></span></div>
                  {doneBtn(x, r)}
                </div>
              </div>
            ); })}</div>
          </section>
        ))}
        {empty && <div className="ym-empty"><Icon name="confetti" /><b>{emptyTitle}</b><span>{noLms ? <NoLms /> : EMPTY[tab.k][1]}</span></div>}
      </div>
    )}
  </>;

  return <div className="yg-page">
    <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>{ygT("Дедлайны")}</h1>
    <p style={{ margin: "6px 0 0", fontFamily: "var(--yg-mono)", fontSize: 13, color: "#8B8B93" }}>{sub}</p>
    <div className="yg-tabs3" style={{ ["--ti" as string]: ti }} role="tablist">
      <span className="yg-tabs3-ind" aria-hidden="true" />
      {tabs.map(([k, l, n]) => <button key={k} role="tab" className={k === "over" && n ? "warn" : ""} aria-selected={k === tab.k} onClick={() => pick(k)}>{l}<i>{n}</i></button>)}
    </div>
    <div className="yg-layout">
      <div className="yg-layout-main">
        <div key={tab.n} className={"yg-dlwrap " + paneCls} style={{ display: "flex", flexDirection: "column", gap: 26, marginTop: 24 }}>
          {groups.map(([title, color, items]) => (
            <section key={title}>
              <h2 className="yg-dlh" style={{ color }}><span>{title}</span><span className="yg-dlh-n">{items.length}</span></h2>
              <div className="yg-dlg">{items.map((x) => { const r = row(x); return (
                <div key={x.id} data-due={isoDay(x.due)} className={"yg-dlr " + r.cls} style={{ ["--c" as string]: x.color }}>
                  <span className="yg-dlr-bar" />
                  <div className="yg-dlr-main"><b>{x.title}</b><span>{x.courseLabel}</span></div>
                  <div className="yg-dlr-when"><span className="yg-dlr-pill"><i /><span>{r.countdown}</span></span><small>{r.due}</small></div>
                  {doneBtn(x, r)}
                </div>
              ); })}</div>
            </section>
          ))}
        </div>
        {empty && <div className="yg-dl-empty2" style={{ marginTop: 24 }}><Icon name="confetti" /><b>{emptyTitle}</b><span>{noLms ? <NoLms /> : EMPTY[tab.k][1]}</span></div>}
      </div>
      <aside className="yg-side">{sidePanel}</aside>
    </div>
  </div>;
}

/** Пока дедлайнов нет совсем — скорее всего не подключён календарь LMS. */
function NoLms() {
  const ygT = useCopy();
  return <>{ygT("Задания приходят из Moodle.")}{" "}<Link href="/settings?s=crs" style={{ color: "var(--acc)" }}>{ygT("Подключить календарь LMS")}</Link></>;
}
