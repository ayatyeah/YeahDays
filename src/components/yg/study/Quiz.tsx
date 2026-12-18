"use client";

/**
 * Тесты с выбором ответа.
 *  Quiz     — «Проверить себя» после лекции: ответ сразу, «Почему не X», разбор всех вариантов.
 *  MockTest — пробный экзамен на время: без подсказок, отметки, сетка вопросов, итог в конце.
 *  Result   — общий итог: кольцо с процентом, ошибки с объяснениями.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import type { CourseKey } from "@/lib/yg/data";
import type { Question } from "@/lib/yg/study";
import { useStudyStore } from "@/store/useStudyStore";
import { useYgStore } from "@/store/useYgStore";
import { Icon } from "../Icon";
import { useYg } from "../state";
import { BackBtn, L4, lectureKey, toTop, useCourse } from "./common";

type Picks = Record<number, number>;

/** Порядок вариантов: перемешанный (настройка «Перемешивать вопросы») или исходный. */
function useOrder(qs: Question[], seed: number) {
  const shuffle = useYgStore((s) => s.prefs.shuffle);
  return useMemo(() => qs.map((q, qi) => {
    const idx = q.options.map((_, i) => i);
    if (!shuffle) return idx;
    let h = (seed * 31 + qi * 7919) >>> 0;
    for (let i = idx.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx;
  }), [qs, seed, shuffle]);
}

export function Quiz({ id, n }: { id: CourseKey; n: number }) {
  const { m, C } = useCourse(id);
  const L = m?.lectures[n] ?? null;
  const qs = L?.questions ?? [];
  const [seed, setSeed] = useState(1);
  const order = useOrder(qs, seed);
  const [qi, setQi] = useState(0);
  const [picks, setPicks] = useState<Picks>({});
  const [open, setOpen] = useState(false);
  const [anim, setAnim] = useState({ d: "", k: 0 });
  const [done, setDone] = useState(false);
  const instant = useYgStore(s => s.prefs.instant);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const saveScore = useStudyStore((s) => s.saveScore);
  if (!m || !L || !qs.length) return null;
  const back = `/courses/${id}/lecture/${n + 1}?p=${L.parts.length}`;

  if (done) return (
    <Result title={L.title} sub={`Лекция ${n + 1}`} qs={qs} picks={picks} color={C.color} backHref={back} backLabel={`Лекция ${n + 1}`}
      onFix={(j) => { setDone(false); setQi(j); setRevealed(r => ({ ...r, [j]: true })); setOpen(true); }}
      onAgain={() => { setPicks({}); setRevealed({}); setQi(0); setOpen(false); setSeed(seed + 1); setDone(false); }} />
  );

  // До «Проверить ответ» ни точки, ни вибрация не выдают, верный ли вариант.
  const shown = (j: number) => instant || !!revealed[j];
  const buzz = (good: boolean) => { try { navigator.vibrate?.(good ? 8 : [12, 40, 12]); } catch { /* без вибрации */ } };
  const Q = qs[qi], ord = order[qi], picked = picks[qi], answered = picked !== undefined && shown(qi), right = picked === Q.answer;
  const goQ = (j: number) => { setAnim({ d: j > qi ? "r" : "l", k: anim.k + 1 }); setQi(j); setOpen(false); toTop(); };
  const finish = () => { const ok = qs.filter((q, j) => picks[j] === q.answer).length; saveScore(lectureKey(id, n), Math.round((ok / qs.length) * 100)); setDone(true); toTop(); };
  const letter = (orig: number) => L4[ord.indexOf(orig)];

  return (
    <div className="yg-st yg-st-page yg-st-qwrap" style={{ ["--c" as string]: C.color }}>
      <div className="yg-st-qtop"><BackBtn href={back} label={`Лекция ${n + 1}`} /><span className="yg-st-mono">{qi + 1} / {qs.length}</span></div>
      <h1 className="yg-st-qtitle">{L.title}</h1>
      <div className="yg-st-dots" aria-hidden="true">{qs.map((q, j) => <i key={j} className={[j === qi ? "on" : "", picks[j] === undefined ? "" : !shown(j) ? "sel" : picks[j] === q.answer ? "ok" : "bad"].join(" ")} />)}</div>
      <div key={qi + ":" + anim.k} className={"yg-st-qcard" + (anim.d ? ` yg-st-qin-${anim.d}${anim.k % 2}` : "")}>
        <p className="yg-st-q">{Q.q}</p>
        <div className="yg-st-opts">
          {ord.map((o, j) => {
            const cls = answered ? (o === Q.answer ? "ok" : o === picked ? "bad" : "dim") : "";
            return (
              <button key={o} className={"yg-st-opt " + cls} aria-pressed={picked === o} disabled={answered} onClick={() => { buzz(!instant || o === Q.answer); setPicks({ ...picks, [qi]: o }); }}>
                <span className="yg-st-key">{L4[j]}</span><span className="yg-st-ot">{Q.options[o]}</span>
                {answered && o === Q.answer && <Icon name="check-circle" fill className="yg-st-opt-ic" />}
                {answered && o === picked && !right && <Icon name="x-circle" fill className="yg-st-opt-ic" />}
              </button>
            );
          })}
        </div>
        {picked !== undefined && !answered && <button className="yg-set-btn primary" onClick={() => { buzz(right); setRevealed(r => ({ ...r, [qi]: true })); }}>Проверить ответ</button>}
        {answered && (
          <div className={"yg-st-why " + (right ? "ok" : "bad")} role="status">
            <b><Icon name={right ? "check-circle" : "x-circle"} fill />{right ? "Верно" : "Неверно"}</b>
            <p>{Q.why}</p>
            {!right && Q.wrong?.[picked] && <div className="yg-st-whynot"><span>Почему не {letter(picked)}</span><p>{Q.wrong[picked]}</p></div>}
            {Q.wrong && <button className="yg-st-more" onClick={() => setOpen(!open)} aria-expanded={open}>Разбор всех вариантов<Icon name="caret-down" /></button>}
            {open && Q.wrong && (
              <ul className="yg-st-all">
                {ord.map((o, j) => <li key={o} className={o === Q.answer ? "ok" : ""} style={{ animationDelay: j * 0.05 + "s" }}><span className="yg-st-key">{L4[j]}</span><div><b>{Q.options[o]}</b><p>{o === Q.answer ? Q.why : Q.wrong?.[o]}</p></div></li>)}
              </ul>
            )}
          </div>
        )}
      </div>
      <div className="yg-st-qnav">
        <button onClick={() => goQ(qi - 1)} disabled={qi === 0}>Назад</button>
        <button className="pri" onClick={() => (qi < qs.length - 1 ? goQ(qi + 1) : finish())}>{qi < qs.length - 1 ? "Дальше" : "Результат"}</button>
      </div>
    </div>
  );
}

export function MockTest({ id }: { id: CourseKey }) {
  const { go } = useYg();
  const { m, C } = useCourse(id);
  const mock = m?.mock;
  const qs = mock?.questions ?? [];
  const order = useOrder(qs, 7);
  const [ti, setTi] = useState(0);
  const [picks, setPicks] = useState<Picks>({});
  const [flags, setFlags] = useState<Record<number, boolean>>({});
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [left, setLeft] = useState((mock?.minutes ?? 0) * 60);
  const [anim, setAnim] = useState({ d: "", k: 0 });
  const saveMock = useStudyStore((s) => s.saveMock);
  const finishRef = useRef<() => void>(() => {});
  useEffect(() => { finishRef.current = () => { if (done) return; const ok = qs.filter((q, j) => picks[j] === q.answer).length; saveMock(id, Math.round((ok / Math.max(1, qs.length)) * 100)); setConfirm(false); setDone(true); }; });
  useEffect(() => {
    if (done || !mock) return;
    // Считаем от момента окончания: в фоновой вкладке таймеры замедляются, и обратный отсчёт отставал.
    const endAt = Date.now() + mock.minutes * 60_000;
    const tick = () => { const s = Math.max(0, Math.ceil((endAt - Date.now()) / 1000)); setLeft(s); if (!s) { window.clearInterval(t); finishRef.current(); } };
    const t = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [done, mock]);
  if (!m || !mock || !qs.length) return null;
  if (done) return (
    <Result title={mock.name} sub={C.code} qs={qs} picks={picks} color={C.color} backHref={"/courses/" + id} backLabel={C.code}
      onAgain={() => { setPicks({}); setFlags({}); setTi(0); setLeft(mock.minutes * 60); setDone(false); }} />
  );
  const Q = qs[ti], ord = order[ti], answeredN = Object.keys(picks).length, flagN = Object.values(flags).filter(Boolean).length;
  const goT = (j: number) => { setAnim({ d: j > ti ? "r" : "l", k: anim.k + 1 }); setTi(j); toTop(); };
  const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, "0");

  return (
    <div className="yg-st yg-st-page" style={{ ["--c" as string]: C.color }}>
      <header className="yg-st-ttop">
        <button className="yg-st-x" onClick={() => go("/courses/" + id, "pop")} aria-label="Выйти из теста"><Icon name="x" /></button>
        <div className="yg-st-ttl"><b>{mock.name}</b><small>{C.code} · {qs.length} вопросов · {mock.minutes} мин</small></div>
        <span className={"yg-st-timer" + (left < 120 ? " low" : "")} role="timer" aria-label={`Осталось ${mm} мин ${left % 60} с`}><Icon name="timer" />{mm}:{ss}</span>
      </header>
      <div className="yg-st-tgrid">
        <section>
          <div className="yg-st-tq-k"><span className="yg-st-mono">Вопрос {ti + 1} из {qs.length}</span><button className="yg-st-flag" onClick={() => setFlags({ ...flags, [ti]: !flags[ti] })} aria-pressed={!!flags[ti]}><Icon name="flag" fill={!!flags[ti]} />Отметить</button></div>
          <div key={ti + ":" + anim.k} className={"yg-st-qcard" + (anim.d ? ` yg-st-qin-${anim.d}${anim.k % 2}` : "")}>
            <p className="yg-st-q">{Q.q}</p>
            <div className="yg-st-opts">{ord.map((o, j) => <button key={o} className={"yg-st-opt" + (picks[ti] === o ? " sel" : "")} onClick={() => setPicks({ ...picks, [ti]: o })} aria-pressed={picks[ti] === o}><span className="yg-st-key">{L4[j]}</span><span className="yg-st-ot">{Q.options[o]}</span></button>)}</div>
          </div>
          <div className="yg-st-qnav"><button onClick={() => goT(ti - 1)} disabled={ti === 0}>Назад</button><button className="pri" onClick={() => (ti < qs.length - 1 ? goT(ti + 1) : setConfirm(true))}>{ti < qs.length - 1 ? "Дальше" : "Завершить"}</button></div>
        </section>
        <aside className="yg-st-tnav" aria-label="Навигация по вопросам">
          <h2>Вопросы</h2>
          <div className="yg-st-cells">{qs.map((_, j) => <button key={j} className={"yg-st-cell" + (picks[j] !== undefined ? " ans" : "") + (j === ti ? " cur" : "") + (flags[j] ? " flag" : "")} onClick={() => goT(j)} aria-current={j === ti ? "step" : undefined} aria-label={`Вопрос ${j + 1}${picks[j] !== undefined ? ", отвечен" : ""}${flags[j] ? ", отмечен" : ""}`}>{j + 1}</button>)}</div>
          <div className="yg-st-tleg"><span style={{ ["--lc" as string]: "color-mix(in srgb, var(--acc) 40%, transparent)" }}><i />Отвечено {answeredN} из {qs.length}</span><span style={{ ["--lc" as string]: "#FFB86B" }}><i />Отмечено {flagN}</span></div>
          <button className="yg-st-btn pri yg-st-submit" onClick={() => setConfirm(true)}>Завершить</button>
        </aside>
      </div>
      {confirm && (
        <div className="yg-st-scrim" onClick={() => setConfirm(false)}>
          <div className="yg-st-dlg" role="dialog" aria-modal="true" aria-labelledby="yg-st-dlg-t" onClick={(e) => e.stopPropagation()}>
            <h2 id="yg-st-dlg-t">Завершить тест?</h2>
            <p>{answeredN < qs.length ? `Без ответа: ${qs.length - answeredN}. Они засчитаются как ошибки.` : "Ответы на все вопросы готовы."}</p>
            <div className="yg-st-acts"><button className="yg-st-btn" onClick={() => setConfirm(false)}>Вернуться</button><button className="yg-st-btn pri" onClick={() => finishRef.current()}>Завершить</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

const CONF_COLORS = ["#7088FF", "#4ADE80", "#FFB86B", "#F38BB5", "#5EE6D0", "#B79CFF"];
const CONF = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.2, d = 70 + ((i * 37) % 60); return { x: Math.round(Math.cos(a) * d), y: Math.round(Math.sin(a) * d), r: (i * 67) % 360, c: CONF_COLORS[i % 6], d: 0.25 + (i % 4) * 0.04 }; });

export function Result({ title, sub, qs, picks, color, backHref, backLabel, onFix, onAgain }: {
  title: string; sub: string; qs: Question[]; picks: Picks; color: string; backHref: string; backLabel: string;
  /** Открыть вопрос с разбором. Без него (пробный экзамен) кнопка ведёт к списку ошибок ниже: сам экзамен уже сдан. */
  onFix?: (j: number) => void; onAgain: () => void;
}) {
  const errorsRef = useRef<HTMLHeadingElement>(null);
  const ok = qs.filter((q, j) => picks[j] === q.answer).length;
  const skip = qs.filter((_, j) => picks[j] === undefined).length;
  const pct = Math.round((ok / qs.length) * 100);
  const miss = qs.map((_, j) => j).filter((j) => picks[j] !== qs[j].answer);
  const rc = pct >= 80 ? "#4ADE80" : pct >= 60 ? "#FFB86B" : "#FF5A5F";
  return (
    <div className="yg-st yg-st-page yg-st-res" style={{ ["--c" as string]: color }}>
      <BackBtn href={backHref} label={backLabel} />
      <section className="yg-st-res-hero" style={{ ["--rc" as string]: rc }}>
        <div className="yg-st-ring" role="img" aria-label={`Результат ${pct} процентов`}>
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle className="bg" cx="60" cy="60" r="52" /><circle className="fg" cx="60" cy="60" r="52" style={{ ["--off" as string]: (326.73 * (1 - pct / 100)).toFixed(2) }} /></svg>
          <span className="yg-st-ring-v" aria-hidden="true"><b className="yg-st-num" style={{ ["--n" as string]: pct }} /><small>%</small></span>
        </div>
        {pct >= 80 && <div className="yg-st-conf" aria-hidden="true">{CONF.map((p, i) => <i key={i} style={{ ["--tx" as string]: p.x + "px", ["--ty" as string]: p.y + "px", ["--rt" as string]: p.r + "deg", ["--cc" as string]: p.c, ["--dl" as string]: p.d + "s" }} />)}</div>}
        <div className="yg-st-res-tx">
          <h1>{pct >= 80 ? "Отлично" : pct >= 60 ? "Неплохо" : "Стоит повторить"}</h1>
          <p>{sub} · {title} · {ok} из {qs.length}</p>
          <div className="yg-st-stats">
            <span className="yg-st-stat" style={{ ["--sc" as string]: "#4ADE80" }}><i />Верно {ok}</span>
            <span className="yg-st-stat" style={{ ["--sc" as string]: "#FF5A5F" }}><i />Ошибки {qs.length - ok - skip}</span>
            {skip > 0 && <span className="yg-st-stat" style={{ ["--sc" as string]: "#6B6B74" }}><i />Без ответа {skip}</span>}
          </div>
        </div>
      </section>
      <div className="yg-st-acts">
        {miss.length > 0 && <button className="yg-st-btn pri" onClick={() => (onFix ? onFix(miss[0]) : errorsRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }))}><Icon name="target" />Разобрать ошибки</button>}
        <button className="yg-st-btn" onClick={onAgain}><Icon name="arrow-counter-clockwise" />Пройти заново</button>
      </div>
      {miss.length > 0 && <>
        <h2 className="yg-st-cap" ref={errorsRef}>Ошибки</h2>
        <div className="yg-st-miss">
          {miss.map((j) => (
            <div key={j} className="yg-st-mcard">
              <b>{qs[j].q}</b>
              {picks[j] !== undefined
                ? <span className="yg-st-ans bad"><Icon name="x-circle" fill />{qs[j].options[picks[j]]}</span>
                : <span className="yg-st-ans none"><Icon name="question" />Без ответа</span>}
              <span className="yg-st-ans ok"><Icon name="check-circle" fill />{qs[j].options[qs[j].answer]}</span>
              <p>{qs[j].why}</p>
            </div>
          ))}
        </div>
      </>}
    </div>
  );
}
