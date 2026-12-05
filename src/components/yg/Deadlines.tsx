"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { clock, fmtLong } from "@/lib/yg/time";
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

export default function Deadlines() {
  const { isMob, now, loading, zones, dlAct } = useYg();
  const w = useWeek();
  const { list, toggle } = useDeadlines();
  const [tab, setTab] = useState<{ k: Tab; dir: string; n: number }>({ k: "todo", dir: "", n: 0 });
  const [pend, setPend] = useState<Record<string, true>>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const ti = TABS.indexOf(tab.k);
  const pick = (k: Tab) => { const j = TABS.indexOf(k); if (j !== ti) setTab((t) => ({ k, dir: j > ti ? "r" : "l", n: t.n + 1 })); };
  zones.current.dl = { prev: ti > 0 ? () => pick(TABS[ti - 1]) : null, next: ti < 2 ? () => pick(TABS[ti + 1]) : null };

  const active = list.filter((x) => !x.done);
  const todo = active.filter((x) => x.rel >= 0).sort((a, b) => a.rel - b.rel);
  const over = active.filter((x) => x.rel < 0).sort((a, b) => a.rel - b.rel);
  const done = list.filter((x) => x.done).sort((a, b) => b.due.getTime() - a.due.getTime());
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayOff = (x: DeadlineRow) => Math.round((new Date(x.due.getFullYear(), x.due.getMonth(), x.due.getDate()).getTime() - today0) / 86_400_000);
  const weekEnd = w.dateOf(6).getTime();
  const groups = (tab.k === "todo"
    ? [["СЕГОДНЯ", "var(--acc)", todo.filter((x) => dayOff(x) === 0)], ["ЭТА НЕДЕЛЯ", "#EDEDEF", todo.filter((x) => dayOff(x) > 0 && x.due.getTime() <= weekEnd)], ["ПОЗЖЕ", "#A1A1AA", todo.filter((x) => dayOff(x) > 0 && x.due.getTime() > weekEnd)]]
    : tab.k === "done" ? [["СДЕЛАНО", "#86EFAC", done]] : [["ПРОСРОЧЕНО", "#FFB86B", over]]
  ).filter((g) => (g[2] as DeadlineRow[]).length) as [string, string, DeadlineRow[]][];

  const flip = (x: DeadlineRow) => {
    if (pend[x.id]) return;
    if (x.done) { toggle(x); return; }
    // Сначала проигрываем анимацию кнопки, потом переносим дедлайн в «Сделано».
    setPend((p) => ({ ...p, [x.id]: true }));
    timers.current.push(window.setTimeout(() => { toggle(x); setPend((p) => { const n = { ...p }; delete n[x.id]; return n; }); }, 950));
  };
  for (const x of list) dlAct.current[x.id] = () => toggle(x);

  const row = (x: DeadlineRow) => {
    const p = !!pend[x.id];
    const urg = !x.done && x.rel >= 0 && x.rel < 1440, ov = !x.done && x.rel < 0;
    return {
      cls: [p ? "pend" : "", x.done ? "done" : ov ? "over" : urg ? "urg" : ""].join(" ").trim(),
      btn: (x.done || p ? "on" : "") + (p ? " pop" : ""),
      countdown: x.done ? "сдано" : ov ? "просрочено " + fmtLong(-x.rel) : "через " + fmtLong(x.rel),
      due: dayWord(x.due, now) + ", " + clock(x.due.getHours() * 60 + x.due.getMinutes()),
      label: (x.done ? "Вернуть в активные: " : "Отметить сделанным: ") + x.title,
    };
  };
  const doneBtn = (x: DeadlineRow, r: ReturnType<typeof row>) => (
    <button className={"yg-done " + r.btn} onClick={() => flip(x)} aria-pressed={x.done} aria-label={r.label}>
      <span className="yg-done-sh" /><span className="yg-done-ring"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
      <span className="yg-done-burst" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <i key={i} style={{ ["--i" as string]: i }} />)}</span>
    </button>
  );
  const tabs = ([["todo", "Назначено", todo.length], ["done", "Сделано", done.length], ["over", "Просрочено", over.length]] as [Tab, string, number][]);
  const sub = `${active.length} активных · ${over.length} просрочено`;
  const paneCls = tab.dir ? `in-${tab.dir}${tab.n % 2}` : "";
  const empty = !groups.length && !loading;
  const noLms = !list.length && !loading;

  if (isMob) return <>
    <header className="ym-hd"><div><h1>Дедлайны</h1><p>{sub}</p></div></header>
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
                <div className="ym-dl-bg"><Icon name={x.done ? "arrow-counter-clockwise" : "check-circle"} fill={!x.done} /><span>{x.done ? "Вернуть" : "Сделано"}</span></div>
                <div className="ym-dl-fg" style={{ ["--c" as string]: x.color }}>
                  <span className="yg-dlr-bar" />
                  <div className="ym-dl-main"><b>{x.title}</b><span>{x.courseLabel}</span><span className="ym-dl-when"><span className="yg-dlr-pill"><i /><span>{r.countdown}</span></span><small>{r.due}</small></span></div>
                  {doneBtn(x, r)}
                </div>
              </div>
            ); })}</div>
          </section>
        ))}
        {empty && <div className="ym-empty"><Icon name="confetti" /><b>{EMPTY[tab.k][0]}</b><span>{noLms ? <NoLms /> : EMPTY[tab.k][1]}</span></div>}
      </div>
    )}
  </>;

  return <>
    <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>Дедлайны</h1>
    <p style={{ margin: "6px 0 0", fontFamily: "var(--yg-mono)", fontSize: 13, color: "#8B8B93" }}>{sub}</p>
    <div className="yg-tabs3" style={{ ["--ti" as string]: ti }} role="tablist">
      <span className="yg-tabs3-ind" aria-hidden="true" />
      {tabs.map(([k, l, n]) => <button key={k} role="tab" className={k === "over" && n ? "warn" : ""} aria-selected={k === tab.k} onClick={() => pick(k)}>{l}<i>{n}</i></button>)}
    </div>
    <div key={tab.n} className={"yg-dlwrap " + paneCls} style={{ display: "flex", flexDirection: "column", gap: 26, marginTop: 24, maxWidth: 860 }}>
      {groups.map(([title, color, items]) => (
        <section key={title}>
          <h2 className="yg-dlh" style={{ color }}><span>{title}</span><span className="yg-dlh-n">{items.length}</span></h2>
          <div className="yg-dlg">{items.map((x) => { const r = row(x); return (
            <div key={x.id} className={"yg-dlr " + r.cls} style={{ ["--c" as string]: x.color }}>
              <span className="yg-dlr-bar" />
              <div className="yg-dlr-main"><b>{x.title}</b><span>{x.courseLabel}</span></div>
              <div className="yg-dlr-when"><span className="yg-dlr-pill"><i /><span>{r.countdown}</span></span><small>{r.due}</small></div>
              {doneBtn(x, r)}
            </div>
          ); })}</div>
        </section>
      ))}
    </div>
    {empty && <div className="yg-dl-empty2" style={{ marginTop: 24 }}><Icon name="confetti" /><b>{EMPTY[tab.k][0]}</b><span>{noLms ? <NoLms /> : EMPTY[tab.k][1]}</span></div>}
  </>;
}

/** Пока дедлайнов нет совсем — скорее всего не подключён календарь LMS. */
function NoLms() {
  return <>Задания приходят из Moodle. <Link href="/settings?s=crs" style={{ color: "var(--acc)" }}>Подключить календарь LMS</Link></>;
}
