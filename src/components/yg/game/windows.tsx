"use client";
/** Окна игры: диалоги, свитки, вопросы, магазин, додзё, кодекс, отчёт. */
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ALL_QUESTIONS, ask, cardById, chapterOfQuestion, CHAPTERS, dueTerms, LEARNED, learnedTerms, questionById, shuffle, TERMS, termsOfCard, termsOfChapter, type Card, type Chapter, type Line } from "@/lib/yg/game/sqat";
import { TermList, TermQuiz } from "./memory";
import { mastered, masteredCount, perksOf, rankIds, TOTAL_Q, useSqatGame } from "@/store/useSqatGame";
import { chip } from "./engine/audio";
import { BH, BW, DRAW } from "./engine/bosses";
import type { RunStats } from "./engine/game";
import { art, HOODIES, human, LOOKS } from "./engine/pixel";
import s from "./game.module.css";

/* ── мелкие части ── */
export function Btn({ main, children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { main?: boolean }) { return <button type="button" className={s.btn + (main ? " " + s.main : "")} {...p}>{children}</button>; }

/** Пиксельная картинка из движка, увеличенная в k раз. */
export function Px({ src, k }: { src: string; k: number }) {
  const ref = useRef<HTMLCanvasElement>(null), sp = art(src);
  useEffect(() => { const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, sp.w, sp.h); g.drawImage(sp.img, 0, 0); }, [sp]);
  return <canvas ref={ref} width={sp.w} height={sp.h} style={{ width: sp.w * k, height: sp.h * k }} aria-hidden="true" />;
}
function BossPic({ k, stun = false }: { k: string; stun?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const g = ref.current!.getContext("2d")!; let raf = 0; const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches; const f = (t: number) => { g.clearRect(0, 0, BW, BH); DRAW[k](g, { t: t / 1000, stun, phase: 0, lx: 0, ly: 0.4, color: "#fff" }); if (!still) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [k, stun]);
  return <canvas ref={ref} width={BW} height={BH} className={s.bossPic} aria-hidden="true" />;
}

export function Win({ title, kicker, children, onClose, color, ok, bad, wide }: { title: string; kicker?: string; children: React.ReactNode; onClose?: () => void; color?: string; ok?: boolean; bad?: boolean; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), cb = useRef(onClose);
  useEffect(() => { cb.current = onClose; });
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null; if (!ref.current!.contains(was)) ref.current!.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => {
      if (e.code === "Escape" && cb.current) { e.preventDefault(); e.stopPropagation(); cb.current(); }
      if (e.key === "Tab") { const f = [...ref.current!.querySelectorAll<HTMLElement>("button:not(:disabled),input,select,summary")]; if (!f.length) return; const i = f.indexOf(document.activeElement as HTMLElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
    };
    window.addEventListener("keydown", k, true); return () => window.removeEventListener("keydown", k, true);
  }, []);
  return (
    <div className={s.over}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={s.win + (wide ? " " + s.wide : "")} data-tone={ok ? "ok" : bad ? "bad" : undefined} style={color ? { ["--c" as string]: color } : undefined}>
        <header className={s.winHead}><div>{kicker && <small>{kicker}</small>}<h2>{title}</h2></div>{onClose && <button className={s.x} onClick={onClose} aria-label="Закрыть">×</button>}</header>
        <div className={s.winBody}>{children}</div>
      </div>
    </div>
  );
}

const Inline = ({ t }: { t: string }) => <>{t.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x, i) => (x.startsWith("**") ? <strong key={i}>{x.slice(2, -2)}</strong> : <Fragment key={i}>{x}</Fragment>))}</>;
export function Notes({ text }: { text: string }) {
  return <div className={s.notes}>{text.split("\n").map((l, i) => l.startsWith("- ") ? <p key={i} className={s.li}><Inline t={l.slice(2)} /></p> : l.startsWith("> ") ? <blockquote key={i}><Inline t={l.slice(2)} /></blockquote> : <p key={i}><Inline t={l} /></p>)}</div>;
}
const CardBody = ({ c }: { c: Card }) => <><Notes text={c.body} /><p className={s.keyLine}>{c.key}</p></>;

/* ── диалог ── */
const NAMES: Record<string, string> = { mentor: "Наставник", hero: "Ты", dev: "Разработчик", tester: "Тестировщик", po: "Product Owner", customer: "Заказчик", sm: "Scrum Master", sponsor: "Спонсор", finance: "Финансы" };
export function DialogWin({ lines, boss, onDone }: { lines: Line[]; boss?: string; onDone: () => void }) {
  const [i, setI] = useState(0), [n, setN] = useState(0), l = lines[i], full = n >= l.text.length, bossName = CHAPTERS.find((c) => c.boss.key === boss)?.boss.name;
  useEffect(() => { if (full) return; const t = setTimeout(() => { setN((v) => v + 2); if (n % 4 === 0) chip.play("talk"); }, 24); return () => clearTimeout(t); }, [n, full]);
  const next = () => { chip.unlock(); if (!full) setN(9999); else if (i + 1 < lines.length) { setI(i + 1); setN(0); } else onDone(); };
  const ref = useRef(next); useEffect(() => { ref.current = next; });
  useEffect(() => { const k = (e: KeyboardEvent) => { if (["Space", "Enter", "KeyE", "KeyJ"].includes(e.code)) { e.preventDefault(); if (!e.repeat) ref.current(); } if (e.code === "Escape") { e.preventDefault(); onDone(); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onDone]);
  const who = l.who.split("-")[0], isBoss = who === "boss";
  return (
    <div className={s.dlgWrap} onClick={next}>
      <div className={s.dlg} role="dialog" aria-label="Разговор" data-side={who === "hero" ? "r" : "l"}>
        <div className={s.face} data-boss={isBoss}>{isBoss ? <BossPic k={boss!} /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/games/sqat/${l.who}.png`} alt="" width={112} height={112} />}</div>
        <div className={s.dlgTx}><b>{isBoss ? bossName : NAMES[who]}</b><p aria-live="polite"><span className={s.sr}>{l.text}</span><span aria-hidden="true">{l.text.slice(0, n)}<span className={s.ghost}>{l.text.slice(n)}</span></span></p></div>
        <span className={s.more} data-on={full} aria-hidden="true">▼</span>
      </div>
      <button className={s.skip} onClick={(e) => { e.stopPropagation(); onDone(); }}>Пропустить</button>
    </div>
  );
}

/* ── свиток ── */
export function CardWin({ id, onClose }: { id: string; onClose: () => void }) {
  const c = cardById(id)!, terms = termsOfCard(id), [check, setCheck] = useState(false);
  // вспомнить сразу после чтения полезнее, чем перечитать
  if (check) return <TermQuiz ids={terms.map((t) => t.id)} title="Закрой свиток и вспомни" onDone={onClose} />;
  return <Win title={c.title} kicker={c.src} onClose={terms.length ? undefined : onClose} wide><CardBody c={c} /><TermList terms={terms} /><Btn main autoFocus onClick={() => terms.length ? setCheck(true) : onClose()}>{terms.length ? "Запомнил, проверь меня" : "Запомнил"}</Btn></Win>;
}

/* ── вопросы ── */
export function Quiz({ ids, title, once, exam, hint, color, onDone, onClose }: { ids: string[]; title: string; once?: boolean; /** без повтора ошибок, в конце процент */ exam?: boolean; hint?: boolean; color?: string; onDone: (wrong: number, usedHint: boolean) => void; onClose?: () => void }) {
  const answer = useSqatGame((v) => v.answer);
  const [queue, setQueue] = useState(ids), [at, setAt] = useState(0), [right, setRight] = useState(0), [wrong, setWrong] = useState(0);
  // queue растёт после ошибки: зависеть от неё нельзя, иначе варианты перемешаются прямо под разбором
  const cur = queue[at], q = useMemo(() => { void at; return ask(questionById(cur)!); }, [cur, at]);
  const [pick, setPick] = useState<number | null>(null), [val, setVal] = useState(""), [cut, setCut] = useState<number | null>(null), [note, setNote] = useState(false);
  const done = pick !== null, ok = done && pick === q.answer, num = q.options.length === 0, next = useRef<HTMLButtonElement>(null);
  const choose = (v: number) => {
    if (done) return; setPick(v); const good = v === q.answer; answer(q.id, good); chip.play(good ? "ok" : "bad");
    if (good) setRight(right + 1); else { setWrong(wrong + 1); if (!once && !exam) setQueue([...queue, q.id]); }
  };
  useEffect(() => { if (done) next.current?.focus({ preventScroll: true }); }, [done]);
  const go = () => { if (at + 1 >= queue.length) { onDone(wrong, cut !== null); return; } setAt(at + 1); setPick(null); setVal(""); setNote(false); };
  const submit = () => { const v = parseFloat(val.replace(",", ".")); if (Number.isFinite(v)) choose(v); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (num || done) return; const i = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code); if (i >= 0 && i < q.options.length && i !== cut) { e.preventDefault(); choose(i); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  const card = cardById(q.card);
  return (
    <Win title={title} kicker={once ? "Щит держится на одном вопросе" : exam ? `Вопрос ${at + 1} из ${ids.length}` : `Верно ${right} из ${ids.length}`} color={color} onClose={onClose} wide>
      {!once && <div className={s.segs + " " + s.prog} aria-hidden="true">{ids.map((_, i) => <i key={i} data-on={i < (exam ? at : right)} />)}</div>}
      <p className={s.q}>{q.q}</p>
      {num ? (
        <form className={s.num} onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <label><span className={s.sr}>Ответ числом</span><input autoFocus inputMode="decimal" autoComplete="off" value={val} disabled={done} onChange={(e) => setVal(e.target.value)} placeholder="Число" data-st={done ? (ok ? "ok" : "bad") : undefined} /></label>{q.unit && <span>{q.unit}</span>}
          {!done && <Btn main type="submit">Ответить</Btn>}
        </form>
      ) : (
        <div className={s.opts}>{q.options.map((o, i) => <button key={o} disabled={done || i === cut} onClick={() => choose(i)} data-st={done ? (i === q.answer ? "ok" : i === pick ? "bad" : "off") : i === cut ? "off" : undefined}><kbd>{i + 1}</kbd><span>{o}</span></button>)}</div>
      )}
      {hint && !done && !num && cut === null && <Btn onClick={() => setCut(shuffle(q.options.map((_, i) => i).filter((i) => i !== q.answer))[0])}>Монокль Дейкстры: убрать один вариант</Btn>}
      {done && (
        <div className={s.why} data-st={ok ? "ok" : "bad"} role="status">
          <b>{ok ? "Верно" : num ? `Нет. Правильно: ${q.answer}${q.unit ? " " + q.unit : ""}` : "Нет"}</b><p>{q.why}</p>
          {!ok && card && (note ? <CardBody c={card} /> : <button className={s.link} onClick={() => setNote(true)}>Открыть свиток «{card.title}»</button>)}
        </div>
      )}
      {done && <button ref={next} type="button" className={s.btn + " " + s.main} onClick={go}>{once ? (ok ? "Разбить щит" : "Ещё не всё потеряно") : at + 1 >= queue.length ? "Готово" : ok || exam ? "Дальше" : "Понял, вопрос вернётся"}</button>}
    </Win>
  );
}

/* ── победа ── */
const time = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
export function WinScreen({ ch, stats, onDone }: { ch: Chapter; stats: RunStats; onDone: () => void }) {
  const acc = stats.right / Math.max(1, stats.right + stats.wrong), grade = acc >= 0.95 ? "S" : acc >= 0.85 ? "A" : acc >= 0.7 ? "B" : "C";
  return (
    <Win title={`${ch.boss.name} повержен`} kicker={ch.lecture ? `Глава ${ch.n} пройдена` : "Прод поднялся"} color={ch.color} ok wide>
      <div className={s.winGrid}><BossPic k={ch.boss.key} stun /><div className={s.grade} data-g={grade}>{grade}</div></div>
      <dl className={s.facts}><div><dt>Точность ответов</dt><dd>{Math.round(acc * 100)}%</dd></div><div><dt>Время</dt><dd>{time(stats.time)}</dd></div><div><dt>Багов побеждено</dt><dd>{stats.kills}</dd></div><div><dt>Токенов</dt><dd>{stats.coins}</dd></div></dl>
      <div className={s.loot}><b>{ch.artifact.name}</b><p>{ch.artifact.desc}</p></div>
      <Btn main autoFocus onClick={onDone}>{ch.n === 12 ? "Написать test summary report" : "Забрать и вернуться в кампус"}</Btn>
    </Win>
  );
}

/* ── магазин ── */
export function Shop({ onClose }: { onClose: () => void }) {
  const v = useSqatGame(), P = perksOf(v);
  const buy = (price: number, p: Parameters<typeof v.patch>[0]) => { if (v.coins < price) { chip.play("bad"); return; } chip.play("coin"); v.patch({ ...p, coins: v.coins - price }); };
  const items = [
    { n: "Кофе", d: `Лечит 2 сердца. С собой ${v.coffee} из ${P.maxCoffee}`, p: 8, off: v.coffee >= P.maxCoffee, f: () => buy(8, { coffee: v.coffee + 1 }) },
    { n: "Ещё одно сердце", d: `Куплено ${v.hearts} из 3`, p: 50 + v.hearts * 40, off: v.hearts >= 3, f: () => buy(50 + v.hearts * 40, { hearts: v.hearts + 1 }) },
    { n: "Заточить меч", d: `Урон +0,5. Куплено ${v.blade} из 3`, p: 45 + v.blade * 40, off: v.blade >= 3, f: () => buy(45 + v.blade * 40, { blade: v.blade + 1 }) },
  ];
  return (
    <Win title="Кофе и апгрейды" kicker="Лавка тестировщика" onClose={onClose} color="#FFC94D" wide>
      <p className={s.purse}><Px src="coin" k={3} />{v.coins}</p>
      <ul className={s.shop}>{items.map((i) => <li key={i.n}><div><b>{i.n}</b><small>{i.d}</small></div><Btn disabled={i.off || v.coins < i.p} onClick={i.f}>{i.off ? "Максимум" : i.p}</Btn></li>)}</ul>
      <h3 className={s.h3}>Худи</h3>
      <ul className={s.shop}>{HOODIES.map((h) => { const own = v.hoodies.includes(h.id), on = v.hoodie === h.id; return <li key={h.id}><HeroPic jacket={h.jacket} /><div><b>{h.name}</b></div><Btn disabled={on || (!own && v.coins < h.price)} onClick={() => own ? v.patch({ hoodie: h.id }) : buy(h.price, { hoodies: [...v.hoodies, h.id], hoodie: h.id })}>{on ? "Надето" : own ? "Надеть" : h.price}</Btn></li>; })}</ul>
    </Win>
  );
}
function HeroPic({ jacket }: { jacket: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, 16, 21); g.drawImage(human({ ...LOOKS.hero, jacket }).down[0].img, 0, 0); }, [jacket]);
  return <canvas ref={ref} width={16} height={21} style={{ width: 32, height: 42 }} className={s.pix} aria-hidden="true" />;
}

/* ── додзё ── */
export function Dojo({ onClose }: { onClose: () => void }) {
  const v = useSqatGame(), [now, setNow] = useState(() => Date.now()), [res, setRes] = useState("");
  const [job, setJob] = useState<{ k: "terms" | "quiz" | "exam"; ids: string[] } | null>(null);
  const known = ALL_QUESTIONS.filter((q) => v.done.includes(chapterOfQuestion(q.id)) || v.q[q.id]).map((q) => q.id), weak = known.filter((i) => !mastered(v.q[i]));
  const due = dueTerms(v.t, now), soon = TERMS.filter((t) => v.t[t.id] && v.t[t.id].l < LEARNED && v.t[t.id].due > now).map((t) => v.t[t.id].due), open = v.done.filter((n) => n < 12).length === 11;
  const end = (n: number, w: number, text: string) => { v.patch({ coins: useSqatGame.getState().coins + Math.max(1, n - w) }); setRes(text); setJob(null); setNow(Date.now()); };
  const start = (k: "terms" | "quiz" | "exam", ids: string[]) => setJob({ k, ids });
  if (job?.k === "terms") return <TermQuiz ids={job.ids} title="Додзё" color="#FF7AA8" onClose={() => { setJob(null); setNow(Date.now()); }} onDone={(w) => end(job.ids.length, w, w ? `Ошибок: ${w}. Эти термины скоро вернутся.` : "Все термины верно.")} />;
  if (job) return <Quiz ids={job.ids} title={job.k === "exam" ? "Экзамен" : "Додзё"} exam={job.k === "exam"} color="#FF7AA8" onClose={() => setJob(null)} onDone={(w) => { const n = job.ids.length, p = Math.round((1 - w / n) * 100); if (job.k === "exam") v.patch({ exam: Math.max(useSqatGame.getState().exam, p) }); end(n, w, job.k === "exam" ? `Экзамен: ${n - w} из ${n}, это ${p}%.` : w ? `Ошибок: ${w}. Эти вопросы ещё вернутся.` : "Ни одной ошибки."); }} />;
  return (
    <Win title="Додзё" kicker="Тренировка памяти" color="#FF7AA8" onClose={onClose}>
      {res && <p className={s.lead} role="status">{res}</p>}
      <dl className={s.facts}>
        <div><dt>Термины закреплены</dt><dd>{learnedTerms(v.t)} из {TERMS.length}</dd></div>
        <div><dt>Вопросы освоены</dt><dd>{masteredCount(v.q)} из {TOTAL_Q}</dd></div>
        {v.exam > 0 && <div><dt>Лучший экзамен</dt><dd>{v.exam}%</dd></div>}
      </dl>
      <div className={s.col}>
        <Btn main={due.length > 0} disabled={!due.length} onClick={() => start("terms", due.slice(0, 15))}>{due.length ? `Повторить термины: ${due.length}` : "Термины пока свежие"}</Btn>
        <Btn main={!due.length && weak.length > 0} disabled={!weak.length} onClick={() => start("quiz", rankIds(weak, v.q).slice(0, 10))}>{weak.length ? `Слабые вопросы: ${weak.length}` : "Слабых вопросов нет"}</Btn>
        <Btn disabled={!open} onClick={() => start("exam", shuffle(CHAPTERS.slice(0, 11).flatMap((c) => shuffle(c.questions).slice(0, 3))).map((q) => q.id))}>{open ? "Экзамен: 33 вопроса" : "Экзамен после 11 глав"}</Btn>
        <Btn onClick={onClose}>Выйти</Btn>
      </div>
      {!due.length && soon.length > 0 && <p className={s.dim}>Следующее повторение через {Math.max(1, Math.ceil((Math.min(...soon) - now) / 60000))} мин. Раньше спрашивать бесполезно: память закрепляется после паузы.</p>}
    </Win>
  );
}

/* ── кодекс ── */
export function Codex({ onClose }: { onClose: () => void }) {
  const v = useSqatGame(), [id, setId] = useState<string | null>(null), c = id ? cardById(id) : null;
  const st = (card: string) => { const qs = ALL_QUESTIONS.filter((q) => q.card === card); return qs.length && qs.every((q) => mastered(v.q[q.id])) ? "ok" : v.cards.includes(card) ? "read" : "new"; };
  if (c) return <Win title={c.title} kicker={c.src} onClose={() => setId(null)} wide><CardBody c={c} /><TermList terms={termsOfCard(c.id)} levels /><Btn main autoFocus onClick={() => setId(null)}>К списку</Btn></Win>;
  return (
    <Win title="Кодекс знаний" kicker={`Вопросы ${masteredCount(v.q)} из ${TOTAL_Q}, термины ${learnedTerms(v.t)} из ${TERMS.length}`} onClose={onClose} wide>
      <p className={s.legend}><span data-st="ok">освоено</span><span data-st="read">прочитано</span><span data-st="new">не открыто</span></p>
      {CHAPTERS.slice(0, 11).map((ch) => { const ts = termsOfChapter(ch.n), n = ch.questions.length + ts.length, m = ch.questions.filter((q) => mastered(v.q[q.id])).length + ts.filter((t) => (v.t[t.id]?.l ?? 0) >= LEARNED).length; return (
        <section key={ch.n} className={s.cdx} style={{ ["--c" as string]: ch.color }}>
          <h3><span>{ch.n}. {ch.title}</span><small>{m}/{n}</small></h3><div className={s.bar} aria-hidden="true"><i style={{ transform: `scaleX(${m / n})` }} /></div>
          <ul>{ch.cards.map((k) => <li key={k.id}><button data-st={st(k.id)} onClick={() => setId(k.id)}>{k.title}</button></li>)}</ul>
        </section>
      ); })}
    </Win>
  );
}

/* ── отчёт по формулам из лекции ── */
export function Report({ onClose, final }: { onClose: () => void; final?: boolean }) {
  const v = useSqatGame(), ran = ALL_QUESTIONS.filter((q) => v.q[q.id]), pass = ran.filter((q) => mastered(v.q[q.id])).length, open = ran.length - pass;
  const erred = ran.filter((q) => v.q[q.id].w > 0), fixed = erred.filter((q) => mastered(v.q[q.id])).length;
  const p = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0), known = learnedTerms(v.t), go = ran.length === TOTAL_Q && open === 0 && known >= TERMS.length * 0.9;
  const weak = CHAPTERS.slice(0, 11).map((c) => ({ c, n: c.questions.filter((q) => v.q[q.id] && !mastered(v.q[q.id])).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 3);
  const rows = [
    ["Execution progress", `${ran.length} / ${TOTAL_Q}`, p(ran.length, TOTAL_Q), "вопросов встретил"],
    ["Pass rate", `${pass} / ${ran.length}`, p(pass, ran.length), "из них освоил"],
    ["Defect removal", `${fixed} / ${erred.length}`, p(fixed, erred.length), erred.length ? "своих ошибок исправил" : "ошибок пока не было"],
    ["Terms coverage", `${known} / ${TERMS.length}`, p(known, TERMS.length), "терминов закрепил"],
  ] as const;
  return (
    <Win title="Test summary report" kicker={final ? "Прод поднялся. Отчёт о тестировании тебя" : "Твоя подготовка по формулам из лекции 2"} onClose={onClose} ok={go} wide>
      <div className={s.metrics}>{rows.map(([n, f, k, d]) => <div key={n}><small>{n}</small><b>{f.endsWith("/ 0") ? "—" : `${k}%`}</b><span>{f.endsWith("/ 0") ? (n === "Pass rate" ? "ответов ещё нет" : d) : `${f} ${d}`}</span><div className={s.bar}><i style={{ transform: `scaleX(${k / 100})` }} /></div></div>)}</div>
      <dl className={s.facts}><div><dt>Боссов побеждено</dt><dd>{v.done.length} из 12</dd></div><div><dt>Открытых дефектов в знаниях</dt><dd>{open}</dd></div>{v.exam > 0 && <div><dt>Лучший экзамен</dt><dd>{v.exam}%</dd></div>}</dl>
      {weak.length > 0 && <p className={s.dim}>Больше всего дефектов: {weak.map((x) => `«${x.c.title}» (${x.n})`).join(", ")}.</p>}
      <div className={s.verdict} data-go={go}><b>{go ? "GO" : "NO-GO"}</b><p>{go ? "Вопросы двух лекций освоены, термины закреплены, открытых дефектов нет. Можно идти на экзамен." : ran.length < TOTAL_Q ? `Ещё не проверено вопросов: ${TOTAL_Q - ran.length}. Высокий pass rate при неполном выполнении ничего не значит.` : open ? `Открытых дефектов: ${open}. Закрой их в додзё.` : `Терминов не закреплено: ${TERMS.length - known}. Повтори их в додзё.`}</p></div>
      <Btn main autoFocus onClick={onClose}>{final ? "В кампус" : "Назад"}</Btn>
    </Win>
  );
}

/* ── настройки ── */
export function SettingsWin({ onClose, onReset }: { onClose: () => void; onReset: () => void }) {
  const v = useSqatGame((x) => x.set), patch = useSqatGame((x) => x.patch), [sure, setSure] = useState(false), up = (p: Partial<typeof v>) => patch({ set: { ...v, ...p } });
  return (
    <Win title="Настройки" onClose={onClose}>
      <div className={s.sets}>
        <label><span>Музыка</span><input type="range" min={0} max={1} step={0.1} value={v.music} onChange={(e) => up({ music: +e.target.value })} /></label>
        <label><span>Звуки</span><input type="range" min={0} max={1} step={0.1} value={v.sfx} onChange={(e) => { up({ sfx: +e.target.value }); chip.play("coin"); }} /></label>
        <fieldset><legend>Сложность боя</legend>{(["Спокойная", "Обычная", "Хард"] as const).map((n, i) => <button key={n} type="button" aria-pressed={v.difficulty === i} onClick={() => up({ difficulty: i as 0 | 1 | 2 })}>{n}</button>)}</fieldset>
        <label className={s.check}><input type="checkbox" checked={v.calm} onChange={(e) => up({ calm: e.target.checked })} /><span>Без тряски экрана</span></label>
      </div>
      <p className={s.dim}>Сложность и тряска применятся при входе в главу.</p>
      <div className={s.col}><Btn main onClick={onClose}>Готово</Btn>{sure ? <Btn onClick={onReset}>Да, стереть весь прогресс</Btn> : <Btn onClick={() => setSure(true)}>Начать с нуля</Btn>}</div>
    </Win>
  );
}
