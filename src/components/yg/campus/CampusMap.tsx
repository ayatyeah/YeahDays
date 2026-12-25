"use client";
/** Карта главного корпуса: откуда → куда, линия по коридорам и шаги словами. */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useCopy } from "@/i18n/useCopy";
import { ENTRIES, findRoute, openCampus, placeById, searchPlaces, type Campus, type Place, type RawCampus, type Step } from "@/lib/yg/campus/route";
import { roomText } from "@/lib/yg/schedule";
import { clock } from "@/lib/yg/time";
import { Icon } from "../Icon";
import { useBack, useWeek, useYg } from "../state";
import MapView, { type MapApi } from "./MapView";
import s from "./map.module.css";

/** Откуда человек обычно заходит: последний выбранный вход. */
const DOOR = "yg-map-entry";
const lastDoor = () => { try { return localStorage.getItem(DOOR); } catch { return null; } };
const USEFUL = Object.entries({ LIBRARY: "Библиотека", DININGHALL: "Столовая", "C1.2.GARDEROB": "Гардероб", ASSEMBLY: "Актовый зал" });
let cache: Campus | null = null;

export default function CampusMap() {
  const ygT = useCopy(), { isMob, go } = useYg(), params = useSearchParams(), week = useWeek();
  const [c, setC] = useState<Campus | null>(cache), [fail, setFail] = useState(0), [bad, setBad] = useState(false);
  useEffect(() => {
    if (cache) return; let on = true;
    import("@/lib/yg/campus/c1.json").then((m) => { cache = openCampus(m.default as unknown as RawCampus); if (on) setC(cache); }).catch(() => { if (on) setBad(true); });
    return () => { on = false; };
  }, [fail]);
  const back = () => go("/schedule", "pop"); useBack(back);

  const askFrom = params.get("from"), askTo = params.get("to");
  const [door, setDoor] = useState("atrium"); useEffect(() => { const d = lastDoor(); if (d && ENTRIES.some((e) => e.id === d)) setDoor(d); }, []);
  const from = useMemo(() => c && ((askFrom ? placeById(c, askFrom) : null) ?? placeById(c, door)), [c, askFrom, door]);
  const to = useMemo(() => (c && askTo ? placeById(c, askTo) : null), [c, askTo]);
  const [lift, setLift] = useState(false);
  const way = useMemo(() => (c && from && to && from.id !== to.id ? findRoute(c, from, to, lift ? "lift" : "any") : null), [c, from, to, lift]);
  // Новый путь открываем с его начала; этаж дальше листает сам человек.
  const [floor, setFloor] = useState(1), key = `${from?.id}>${to?.id}`, seen = useRef("");
  useEffect(() => { if (!c || seen.current === key) return; seen.current = key; setFloor(way ? way.legs[0].floor : to?.floor ?? 1); }, [c, key, way, to]);

  const [pick, setPick] = useState<"from" | "to" | null>(null), api = useRef<MapApi>(null), frame = useRef<HTMLDivElement>(null);
  const set = (a: string | null, b: string | null) => { const q = new URLSearchParams(); if (a) q.set("from", a); if (b) q.set("to", b); window.history.replaceState(null, "", q.size ? `/map?${q}` : "/map"); };
  const choose = (which: "from" | "to", p: Place) => {
    if (which === "from" && !p.room) { try { localStorage.setItem(DOOR, p.id); } catch {} setDoor(p.id); }
    // Начало и конец в одном месте — не путь: прежнее второе поле освобождаем.
    const a = which === "from" ? p.id : askFrom, b = which === "to" ? p.id : askTo, other = which === "from" ? to?.id : from?.id;
    set(which === "to" && other === p.id ? null : a, which === "from" && other === p.id ? null : b); setPick(null);
  };
  const today = useMemo(() => {
    if (!c) return []; const seenRooms = new Set<string>();
    return week.blocks(week.today === 6 ? 7 : week.today).flatMap((b) => { const p = b.room.endsWith(" · Главный") ? placeById(c, b.room) : null; if (!p || seenRooms.has(p.id)) return []; seenRooms.add(p.id); return [{ p, note: `${clock(b.s)} · ${roomText(b.room)}` }]; });
  }, [c, week]);
  const nameOf = (p: Place) => (p.room && !p.room.name ? p.name : ygT(p.name));

  const leg = way?.legs.find((l) => l.floor === floor) ?? null, last = way ? way.legs[way.legs.length - 1] : null;
  const mins = way ? Math.max(1, Math.round(way.seconds / 60)) : 0;
  return <div className={`yg-page ${s.page}`} aria-busy={!c && !bad}>
    <button className={isMob ? "ym-back" : "yg-crs-back"} onClick={back}><Icon name="caret-left" />{ygT("Расписание")}</button>
    <header className={isMob ? "ym-hd" : "yg-courses-heading"}><div><h1>{ygT("Карта корпуса")}</h1></div></header>
    <div className={s.layout}>
      <div className={s.fields}>
        <div>
          <button onClick={() => setPick(pick === "from" ? null : "from")} aria-expanded={pick === "from"}><i data-dot="from" /><span><small>{ygT("Откуда")}</small><b>{from ? nameOf(from) : "…"}</b></span></button>
          <button onClick={() => setPick(pick === "to" ? null : "to")} aria-expanded={pick === "to"}><i data-dot="to" /><span><small>{ygT("Куда")}</small><b data-empty={!to}>{to ? nameOf(to) : ygT("Выбери кабинет")}</b></span></button>
        </div>
        <button className={s.swap} disabled={!to || !from} onClick={() => set(to!.id, from!.id)} aria-label={ygT("Поменять местами")}><Icon name="arrows-down-up" /></button>
      </div>
      {pick && c && <Picker key={pick} c={c} which={pick} today={today} nameOf={nameOf} onPick={(p) => choose(pick, p)} onClose={() => setPick(null)} />}
      <div ref={frame} className={s.map} hidden={!!pick && isMob}>
        {c ? <MapView c={c} floor={floor} leg={leg} target={to?.room ?? null} startId={from?.id ?? null} api={api} label={ygT("План этажа")} next={way && leg && leg !== last ? ygT(`На ${last!.floor} этаж`) : null}
          onPick={(id) => { const p = placeById(c, id); if (p) choose("to", p); }} /> : bad ? <div className={s.wait}><p role="alert">{ygT("Нет связи")}</p><button onClick={() => { setBad(false); setFail(fail + 1); }}>{ygT("Повторить")}</button></div> : <i className={s.sk} />}
        {c && <div className={s.floors} role="group" aria-label={ygT("Этаж")}>{[3, 2, 1].map((n) => <button key={n} aria-pressed={n === floor} data-way={!!way?.legs.some((l) => l.floor === n)} onClick={() => setFloor(n)}>{n}</button>)}</div>}
        {c && !isMob && <div className={s.zoom}><button onClick={() => api.current?.zoom(1.5)} aria-label={ygT("Приблизить")}><Icon name="plus" /></button><button onClick={() => api.current?.zoom(1 / 1.5)} aria-label={ygT("Отдалить")}><span aria-hidden="true">−</span></button></div>}
      </div>
      <section className={s.info} hidden={!!pick && isMob} aria-live="polite">
        {askTo && c && !to && <p className={s.none} role="alert">{ygT("Этого кабинета нет на плане")}</p>}
        {way && <>
          <div className={s.sum}><p><b>≈ {mins} {ygT("мин")}</b><span>{Math.round(way.metres / 5) * 5} {ygT("м")}</span></p>{way.by && <button aria-pressed={lift} onClick={() => setLift(!lift)}><Icon name="elevator" />{ygT("На лифте")}</button>}</div>
          <ol className={s.steps}>{way.steps.map((x, i) => <StepRow key={i} x={x} by={way.by} to={to!} name={nameOf(to!)} on={"floor" in x && x.floor === floor} onFloor={(n) => { setFloor(n); frame.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }} />)}</ol>
        </>}
        <p className={s.credit}>{ygT("Планы этажей:")} <a data-no-i18n href="https://github.com/Yuujiso/aitumap" target="_blank" rel="noopener noreferrer">Yuujiso/aitumap</a></p>
      </section>
    </div>
  </div>;
}

function StepRow({ x, by, to, name, on, onFloor }: { x: Step; by: "stairs" | "lift" | null; to: Place; name: string; on: boolean; onFloor: (n: number) => void }) {
  const ygT = useCopy(), m = "metres" in x ? Math.max(1, Math.round(x.metres)) : 0;
  let icon = "arrow-up", text: string, note = "";
  if (x.kind === "go") {
    if (x.side) icon = x.side === "left" ? "arrow-bend-up-left" : "arrow-bend-up-right";
    text = x.after === "entry" ? ygT("Иди прямо") : x.after === "room" ? (x.side === "left" ? ygT("Из кабинета налево") : x.side === "right" ? ygT("Из кабинета направо") : ygT("Из кабинета прямо"))
      : by === "lift" ? ygT("Из лифта по линии на плане") : x.side === "left" ? ygT("С лестницы налево") : x.side === "right" ? ygT("С лестницы направо") : ygT("С лестницы прямо");
  } else if (x.kind === "turn") { icon = x.side === "left" ? "arrow-bend-up-left" : "arrow-bend-up-right"; text = x.side === "left" ? ygT("Поверни налево") : ygT("Поверни направо"); }
  else if (x.kind === "climb") { icon = x.by === "lift" ? "elevator" : "stairs"; text = x.by === "lift" ? ygT(`На лифте на ${x.to} этаж`) : x.to > x.from ? ygT(`Поднимись по лестнице на ${x.to} этаж`) : ygT(`Спустись по лестнице на ${x.to} этаж`); }
  else { icon = "map-pin"; const where = x.side === "left" ? ygT("слева") : x.side === "right" ? ygT("справа") : ygT("прямо"); text = `${name} — ${where}`; if (x.guess) { text = name; note = ygT("Дверь на плане не отмечена: смотри номера на месте"); } }
  const floor = x.kind === "climb" ? x.to : x.kind === "arrive" ? to.floor : x.floor;
  return <li><button data-kind={x.kind} data-on={on} onClick={() => onFloor(floor)}><Icon name={icon} fill={x.kind === "arrive"} /><span>{text}{note && <small>{note}</small>}</span>{m > 0 && <em>{m} {ygT("м")}</em>}</button></li>;
}

function Picker({ c, which, today, nameOf, onPick, onClose }: { c: Campus; which: "from" | "to"; today: { p: Place; note: string }[]; nameOf: (p: Place) => string; onPick: (p: Place) => void; onClose: () => void }) {
  const ygT = useCopy(), [q, setQ] = useState(""), late = useDeferredValue(q), found = useMemo(() => searchPlaces(c, late), [c, late]);
  const input = useRef<HTMLInputElement>(null); useEffect(() => { input.current?.focus({ preventScroll: true }); }, []);
  const doors = which === "from" ? ENTRIES.map((e) => placeById(c, e.id)!) : [], useful = USEFUL.map(([id]) => placeById(c, id)).filter((p): p is Place => !!p);
  const row = (p: Place, note?: string) => <li key={p.id}><button onClick={() => onPick(p)}><Icon name="map-pin" /><b>{nameOf(p)}</b><small>{note ?? ygT(`${p.floor} этаж`)}</small></button></li>;
  return <div className={s.picker} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
    <label><Icon name="magnifying-glass" /><input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && found[0]) onPick(found[0]); }} placeholder={ygT("Номер кабинета")} aria-label={which === "from" ? ygT("Откуда") : ygT("Куда")} autoComplete="off" autoCapitalize="characters" enterKeyHint="search" maxLength={24} />
      <button onClick={onClose} aria-label={ygT("Закрыть")}><Icon name="x" /></button></label>
    {q.trim() ? (found.length ? <ul>{found.map((p) => row(p))}</ul> : <p className={s.none}>{ygT("Ничего не нашлось")}</p>) : <>
      {doors.length > 0 && <ul>{doors.map((p) => row(p))}</ul>}
      {today.length > 0 && <><h2>{ygT("Пары дня")}</h2><ul>{today.map((x) => row(x.p, x.note))}</ul></>}
      <h2>{ygT("Места")}</h2><ul>{useful.map((p) => row(p))}</ul></>}
  </div>;
}
