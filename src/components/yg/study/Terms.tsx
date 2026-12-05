"use client";

/** Термины курса: карточки (переворот, «Помню» / «Ещё раз») и шпаргалка с поиском. */

import { useState } from "react";
import type { CourseKey } from "@/lib/yg/data";
import { Icon } from "../Icon";
import { BackBtn, Mark, useCourse } from "./common";

export function Flashcards({ id }: { id: CourseKey }) {
  const { m, C } = useCourse(id);
  const terms = m?.terms ?? [];
  const [deck, setDeck] = useState<number[]>(() => terms.map((_, i) => i));
  const [ci, setCi] = useState(0);
  const [flip, setFlip] = useState(false);
  const [known, setKnown] = useState<number[]>([]);
  const [again, setAgain] = useState<number[]>([]);
  const [anim, setAnim] = useState(0);
  if (!m || !terms.length) return null;
  const done = ci >= deck.length, T = done ? null : terms[deck[ci]];
  const next = (k: boolean) => { (k ? setKnown : setAgain)((l) => [...l, deck[ci]]); setFlip(false); setCi(ci + 1); setAnim(anim + 1); };
  const restart = (d: number[]) => { setDeck(d); setCi(0); setKnown([]); setAgain([]); setFlip(false); setAnim(anim + 1); };
  const shuffle = () => { const rest = deck.slice(ci); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } setDeck([...deck.slice(0, ci), ...rest]); setFlip(false); setAnim(anim + 1); };

  return (
    <div className="yg-st yg-st-page yg-st-cwrap" style={{ ["--c" as string]: C.color }}>
      <div className="yg-st-qtop"><BackBtn href={"/courses/" + id} label={C.code} /><span className="yg-st-mono">{Math.min(ci + 1, deck.length)} / {deck.length}</span></div>
      <h1 className="yg-st-qtitle">Карточки</h1>
      <div className="yg-st-dots" aria-hidden="true">{deck.map((t, i) => <i key={i} className={[i === ci ? "on" : "", known.includes(t) && i < ci ? "ok" : again.includes(t) && i < ci ? "sel" : ""].join(" ")} />)}</div>
      {T ? <>
        <div className="yg-st-stack">
          <span className="yg-st-ghost g2" aria-hidden="true" /><span className="yg-st-ghost g1" aria-hidden="true" />
          <div key={anim} className={"yg-st-cin" + (anim ? ` in-r${anim % 2}` : "")}>
            <button className={"yg-st-card" + (flip ? " flip" : "")} onClick={() => setFlip(!flip)} aria-label={flip ? "Показать термин" : "Показать определение"}>
              <span className="yg-st-face front"><small>{T.en}</small><b>{T.term}</b><Icon name="arrow-counter-clockwise" className="yg-st-flipic" /></span>
              <span className="yg-st-face back"><small>{T.term}</small><p>{T.def}</p></span>
            </button>
          </div>
        </div>
        <div className="yg-st-cact">
          <button className="yg-st-btn again" onClick={() => next(false)}>Ещё раз</button>
          <button className="yg-st-btn yg-st-icb" onClick={shuffle} aria-label="Перемешать"><Icon name="shuffle" /></button>
          <button className="yg-st-btn pri" onClick={() => next(true)}>Помню</button>
        </div>
      </> : (
        <div className="yg-st-cdone">
          <Icon name="check-circle" fill /><b>Все карточки пройдены</b><span>Помню {known.length} · Ещё раз {again.length}</span>
          <div className="yg-st-acts">{again.length > 0 && <button className="yg-st-btn pri" onClick={() => restart(again)}>Повторить {again.length}</button>}<button className="yg-st-btn" onClick={() => restart(terms.map((_, i) => i))}>Сначала</button></div>
        </div>
      )}
    </div>
  );
}

export function CheatSheet({ id }: { id: CourseKey }) {
  const { m, C } = useCourse(id);
  const [q, setQ] = useState("");
  const [grp, setGrp] = useState<number | "all">("all");
  if (!m) return null;
  const needle = q.trim().toLowerCase();
  const lectures = [...new Set(m.terms.map((t) => t.lecture))].sort((a, b) => a - b);
  const titleOf = (i: number) => m.lectures[i]?.title ?? m.planned?.[i] ?? `Лекция ${i + 1}`;
  const hits = m.terms.filter((t) => (grp === "all" || t.lecture === grp) && (!needle || `${t.term} ${t.en ?? ""} ${t.def}`.toLowerCase().includes(needle)));
  return (
    <div className="yg-st yg-st-page" style={{ ["--c" as string]: C.color }}>
      <BackBtn href={"/courses/" + id} label={C.code} />
      <div className="yg-st-hrow">
        <div><h1>Шпаргалка</h1><p>{hits.length} из {m.terms.length}</p></div>
        <label className="yg-st-search"><Icon name="magnifying-glass" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск" aria-label="Поиск по терминам" />{q && <button className="yg-st-clr" onClick={() => setQ("")} aria-label="Очистить поиск"><Icon name="x" /></button>}</label>
      </div>
      {lectures.length > 1 && (
        <div className="yg-st-chips" role="group" aria-label="Лекции">
          <button className="yg-st-chip" onClick={() => setGrp("all")} aria-pressed={grp === "all"}>Все</button>
          {lectures.map((i) => <button key={i} className="yg-st-chip" onClick={() => setGrp(i)} aria-pressed={grp === i}>Лекция {i + 1}</button>)}
        </div>
      )}
      {lectures.map((i) => {
        const items = hits.filter((t) => t.lecture === i);
        if (!items.length) return null;
        return (
          <section key={i} className="yg-st-grp">
            <h2><span>Л{i + 1}</span>{titleOf(i)}</h2>
            <dl className="yg-st-terms">{items.map((t, j) => <div key={t.term} className="yg-st-term" style={{ animationDelay: j * 0.04 + "s" }}><dt><Mark s={t.term} q={needle} />{t.en && <small>{t.en}</small>}</dt><dd><Mark s={t.def} q={needle} /></dd></div>)}</dl>
          </section>
        );
      })}
      {!hits.length && <div className="yg-st-empty"><Icon name="magnifying-glass" /><b>Ничего не нашлось</b></div>}
    </div>
  );
}
