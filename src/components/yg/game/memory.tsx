"use client";
/** Запоминание терминов: список с лесенкой, проверка и разминка. */
import { useEffect, useMemo, useRef, useState } from "react";
import { LEARNED, mask, termById, termOptions, typedRight, type Term } from "@/lib/yg/game/sqat";
import { useSqatGame } from "@/store/useSqatGame";
import { chip } from "./engine/audio";
import { Btn, Win } from "./windows";
import s from "./game.module.css";

const STEP = ["не встречал", "прочитал", "узнаю", "вспоминаю", "закрепил"];
export function TermList({ terms, levels }: { terms: Term[]; levels?: boolean }) {
  const t = useSqatGame((v) => v.t);
  if (!terms.length) return null;
  return (
    <dl className={s.terms}>
      {terms.map((x) => { const l = t[x.id]?.l ?? 0; return (
        <div key={x.id}><dt>{x.en}{levels && <span className={s.pips} role="img" aria-label={STEP[l]} title={STEP[l]}>{[1, 2, 3, 4].map((i) => <i key={i} data-on={l >= i} />)}</span>}</dt><dd>{x.def}</dd></div>
      ); })}
    </dl>
  );
}

/**
 * Способ вопроса зависит от ступени: сначала выбрать термин по определению, потом значение по термину,
 * на последней ступени написать самому.
 */
export function TermQuiz({ ids, title, color, onDone, onClose }: { ids: string[]; title: string; color?: string; onDone: (wrong: number) => void; onClose?: () => void }) {
  const [queue, setQueue] = useState(ids), [at, setAt] = useState(0), [right, setRight] = useState(0), [wrong, setWrong] = useState(0);
  const [res, setRes] = useState<{ ok: boolean; picked: string } | null>(null), [val, setVal] = useState(""), next = useRef<HTMLButtonElement>(null);
  const id = queue[at], again = queue.indexOf(id) < at, t = termById(id)!;
  const { typed, back, opts } = useMemo(() => { void at; const l = useSqatGame.getState().t[id]?.l ?? 0; return { typed: l >= LEARNED - 1 && !again, back: l === 2, opts: termOptions(id) }; }, [id, at, again]);
  const answer = (ok: boolean, picked = "") => {
    if (res) return; setRes({ ok, picked }); chip.play(ok ? "ok" : "bad"); useSqatGame.getState().term(id, ok, typed ? LEARNED : LEARNED - 1);
    if (ok) setRight(right + 1); else { setWrong(wrong + 1); setQueue([...queue, id]); }
  };
  useEffect(() => { if (res) next.current?.focus({ preventScroll: true }); }, [res]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (typed || res) return; const i = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code); if (i >= 0 && opts[i]) { e.preventDefault(); answer(opts[i] === id, opts[i]); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  const go = () => { if (at + 1 >= queue.length) { onDone(wrong); return; } setAt(at + 1); setRes(null); setVal(""); };
  const other = res && !res.ok && res.picked ? termById(res.picked) : null;
  return (
    <Win title={title} kicker={`Термины: ${right} из ${ids.length}`} color={color} onClose={onClose} wide>
      <div className={s.segs + " " + s.prog} aria-hidden="true">{ids.map((x, i) => <i key={x} data-on={i < right} />)}</div>
      <p className={s.q}>{back && !typed ? <>Что такое <strong>{t.en}</strong>?</> : t.def}</p>
      {typed && <p className={s.mask} aria-label="Подсказка: первые буквы">{mask(t.en)}</p>}
      {typed ? (
        <form className={s.num} onSubmit={(e) => { e.preventDefault(); if (val.trim()) answer(typedRight(t, val)); }}>
          <label><span className={s.sr}>Напиши термин</span><input key={at} className={s.wide2} autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} value={val} disabled={!!res} onChange={(e) => setVal(e.target.value)} placeholder="Термин на английском" data-st={res ? (res.ok ? "ok" : "bad") : undefined} /></label>
          {!res && <><Btn main type="submit">Ответить</Btn><Btn type="button" onClick={() => answer(false)}>Не помню</Btn></>}
        </form>
      ) : (
        <div className={s.opts}>{opts.map((o, i) => <button key={o} disabled={!!res} onClick={() => answer(o === id, o)} data-st={res ? (o === id ? "ok" : o === res.picked ? "bad" : "off") : undefined}><kbd>{i + 1}</kbd><span>{back ? termById(o)!.def : termById(o)!.en}</span></button>)}</div>
      )}
      {res && (
        <div className={s.why} data-st={res.ok ? "ok" : "bad"} role="status">
          <b>{res.ok ? "Верно" : "Нет"}</b><p><strong>{t.en}</strong>: {t.def}</p>
          {other && <p>А <strong>{other.en}</strong> — это другое: {other.def}</p>}
        </div>
      )}
      {res && <button ref={next} type="button" className={s.btn + " " + s.main} onClick={go}>{at + 1 >= queue.length ? "Готово" : res.ok ? "Дальше" : "Понял, термин вернётся"}</button>}
    </Win>
  );
}
