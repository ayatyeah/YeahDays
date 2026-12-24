"use client";

/** Страница курса с материалами: прогресс, «Продолжить», инструменты, список лекций. */

import type { CourseKey } from "@/lib/yg/data";
import type { ReactNode } from "react";
import { useStudyStore } from "@/store/useStudyStore";
import { plural } from "@/lib/yg/time";
import { spotMove } from "../fx";
import { Icon } from "../Icon";
import { useYg } from "../state";
import GameEntry from "./GameEntry";
import { BackBtn, lectureKey, qWord, useCourse } from "./common";

export default function CourseHome({ id, children }: { id: CourseKey; children?: ReactNode }) {
  const { go } = useYg();
  const { m, C } = useCourse(id);
  const read = useStudyStore((s) => s.read);
  const best = useStudyStore((s) => s.best);
  const mockBest = useStudyStore((s) => s.mockBest[id]);
  if (!m) return null;
  const base = "/courses/" + id;
  const total = Math.max(m.lectures.length, m.planned?.length ?? 0);
  const rows = Array.from({ length: total }, (_, i) => {
    const L = m.lectures[i] ?? null;
    const parts = L?.parts.length ?? 0, readN = read[lectureKey(id, i)]?.length ?? 0, score = best[lectureKey(id, i)];
    const st = !L ? "soon" : score !== undefined ? "done" : readN > 0 ? "cur" : "new";
    return { i, L, title: L?.title ?? m.planned?.[i] ?? `Лекция ${i + 1}`, parts, readN, score, st };
  });
  const doneN = rows.filter((r) => r.st === "done").length;
  // «Продолжить»: первая начатая, иначе первая непройденная лекция с материалами.
  const next = rows.find((r) => r.st === "cur") ?? rows.find((r) => r.st === "new") ?? rows.find((r) => r.L);
  const nextPart = next ? Math.min(next.readN, Math.max(0, next.parts - 1)) : 0;

  return (
    <div className="yg-st yg-st-page" style={{ ["--c" as string]: C.color }}>
      <BackBtn href="/courses" label="Курсы" />
      <header className="yg-st-chead"><span className="yg-st-tilebig">{C.code}</span><div><h1>{C.name}</h1><p>{C.teachers}</p></div></header>
      <div className="yg-st-prog">
        <div className="yg-st-segs" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {rows.map((r) => <i key={r.i} className={r.st === "done" ? "done" : r.st === "cur" ? "cur" : ""} style={{ animationDelay: r.i * 0.04 + "s" }} />)}
        </div>
        <span className="yg-st-mono">{doneN} / {total}</span>
      </div>
      <div className="yg-st-top2">
        {next?.L && (
          <button className="yg-st-resume" onClick={() => go(`${base}/lecture/${next.i + 1}?p=${nextPart + 1}`, "push")} onMouseMove={spotMove}>
            <span className="yg-st-kicker">Лекция {next.i + 1} · часть {nextPart + 1} из {next.parts}</span>
            <b>{next.title}</b>
            <small>{next.L.parts[nextPart]?.title.ru}</small>
            <span className="yg-st-go">{next.readN ? "Продолжить" : "Начать"}<Icon name="arrow-right" /></span>
          </button>
        )}
        <div className="yg-st-tools">
          {m.terms.length > 0 && <Tool onClick={() => go(base + "/cards", "push")} c="#B79CFF" icon="cards" t="Карточки" s={m.terms.length + " терминов"} />}
          {m.terms.length > 0 && <Tool onClick={() => go(base + "/cheat", "push")} c="#5EE6D0" icon="notebook" t="Шпаргалка" s={((n) => `${n} ${plural(n, "лекция", "лекции", "лекций")}`)(rows.filter((r) => r.L).length)} />}
          {m.mock && <Tool onClick={() => go(base + "/test", "push")} c="#FFB86B" icon="timer" t={m.mock.name} s={`${qWord(m.mock.questions.length)} · ${m.mock.minutes} мин${mockBest !== undefined ? ` · лучший ${mockBest}%` : ""}`} />}
        </div>
      </div>
      {id === "sqat" && <GameEntry />}
      <h2 className="yg-st-cap">Лекции</h2>
      <ol className="yg-st-lecs">
        {rows.map((r) => (
          <li key={r.i}>
            <button className={"yg-st-lec " + r.st} disabled={!r.L} onClick={() => go(`${base}/lecture/${r.i + 1}`, "push")}>
              <span className="yg-st-lec-n">{String(r.i + 1).padStart(2, "0")}</span>
              <span className="yg-st-lec-tx"><b>{r.title}</b>{r.L && <small>{r.parts} {plural(r.parts, "часть", "части", "частей")} · {qWord(r.L.questions.length)}</small>}</span>
              {r.st === "done" && <span className={"yg-st-pill " + ((r.score ?? 0) >= 80 ? "ok" : "mid")}><Icon name="check-circle" fill />{r.score}%</span>}
              {r.st === "cur" && <span className="yg-st-pill now">Читаю</span>}
              {r.st === "soon" && <span className="yg-st-pill soon">Скоро</span>}
            </button>
          </li>
        ))}
      </ol>
      {children}
    </div>
  );
}

function Tool({ onClick, c, icon, t, s }: { onClick: () => void; c: string; icon: string; t: string; s: string }) {
  return (
    <button className="yg-st-tool" onClick={onClick} onMouseMove={spotMove} style={{ ["--tc" as string]: c }}>
      <span className="yg-st-tool-ic"><Icon name={icon} /></span>
      <span className="yg-st-tool-tx"><b>{t}</b><small>{s}</small></span>
      <Icon name="caret-right" className="yg-st-chev" />
    </button>
  );
}
