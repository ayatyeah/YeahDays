"use client";

/** Конспект лекции: части слева (на телефоне — список по кнопке), RU/EN, «Коротко», в конце — «Проверить себя». */

import { Fragment, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { CourseKey } from "@/lib/yg/data";
import { readMinutes } from "@/lib/yg/study/blocks";
import { useStudyStore } from "@/store/useStudyStore";
import { Icon } from "../Icon";
import { useYg } from "../state";
import { Notes } from "./Blocks";
import { BackBtn, lectureKey, qWord, toTop, tx, useCourse } from "./common";
import "./lecture.css";

export default function Lecture({ id, n }: { id: CourseKey; n: number }) {
  const { go } = useYg();
  const params = useSearchParams();
  const { m, C } = useCourse(id);
  const L = m?.lectures[n] ?? null;
  const [part, setPart] = useState(() => Math.max(0, (Number(params.get("p")) || 1) - 1));
  const [dir, setDir] = useState<{ d: "l" | "r" | ""; k: number }>({ d: "", k: 0 });
  const [lang, setLang] = useState<"ru" | "en">("ru");
  const [short, setShort] = useState(false);
  const [toc, setToc] = useState(false);
  const markRead = useStudyStore((s) => s.markRead);
  const pi = L ? Math.min(part, L.parts.length - 1) : 0;
  useEffect(() => { if (L) markRead(lectureKey(id, n), pi); }, [L, id, n, pi, markRead]);
  if (!m || !L) return null;
  const P = L.parts[pi];
  const hasEn = L.parts.some((p) => p.notes.en);
  const t = lang === "en" ? { short: "Short", lec: "Lecture", prev: "Previous", next: "Next", check: "Check yourself", part: "Part", sum: "Key points", min: "min", list: "Lecture parts" } : { short: "Коротко", lec: "Лекция", prev: "Назад", next: "Дальше", check: "Проверить себя", part: "Часть", sum: "Главное", min: "мин", list: "Части лекции" };
  const to = (i: number) => { setDir({ d: i > pi ? "r" : "l", k: dir.k + 1 }); setPart(i); setToc(false); toTop(); };
  const block = L.parts.slice(0, pi + 1).findLast((p) => p.block)?.block;

  return (
    <div className="yg-st yg-st-page yg-lc" style={{ ["--c" as string]: C.color }}>
      <div className="yg-st-rbar">
        <BackBtn href={"/courses/" + id} label={C.code} />
        <div className="yg-st-rbar-r">
          {hasEn && <div className="yg-st-seg" role="group" aria-label="Язык конспекта"><button onClick={() => setLang("ru")} aria-pressed={lang === "ru"}>RU</button><button onClick={() => setLang("en")} aria-pressed={lang === "en"}>EN</button></div>}
          {L.parts.some((p) => p.short) && <button className="yg-st-tg" onClick={() => setShort(!short)} aria-pressed={short}><Icon name="lightning" />{t.short}</button>}
        </div>
      </div>
      <div className="yg-st-rprog" aria-hidden="true">{L.parts.map((_, i) => <i key={i} className={i <= pi ? "on" : ""} />)}</div>
      <div className="yg-st-rgrid">
        <button className="yg-lc-pick" onClick={() => setToc(!toc)} aria-expanded={toc} aria-controls="yg-lc-toc" aria-label={t.list}>
          <Icon name="list" /><span><b>{tx(P.title, lang)}</b><small>{t.part} {pi + 1} / {L.parts.length}</small></span><Icon name="caret-down" />
        </button>
        <nav id="yg-lc-toc" className={"yg-st-toc" + (toc ? " open" : "")} aria-label={t.list}>
          {!L.parts.some((p) => p.block) && <span className="yg-lc-tb">{t.lec} {n + 1}</span>}
          {L.parts.map((p, i) => (
            <Fragment key={i}>
              {p.block && <span className="yg-lc-tb">{tx(p.block, lang)}</span>}
              <button className={"yg-st-toc-i" + (i < pi ? " read" : "")} onClick={() => to(i)} aria-current={i === pi ? "step" : undefined}>
                <span>{String(i + 1).padStart(2, "0")}</span>{tx(p.title, lang)}
              </button>
            </Fragment>
          ))}
        </nav>
        <article key={pi + ":" + dir.k} className={"yg-st-art" + (dir.d ? ` yg-st-qin-${dir.d}${dir.k % 2}` : "")} lang={lang}>
          <div className="yg-lc-k"><b>{block ? tx(block, lang) : `${t.lec} ${n + 1}`}</b><span>{t.part} {pi + 1} / {L.parts.length}</span>{!short && <span>{readMinutes(tx(P.notes, lang))} {t.min}</span>}</div>
          <h1>{tx(P.title, lang)}</h1>
          {!(short && P.short) && <Notes text={tx(P.notes, lang)} lang={lang} />}
          {P.short && <section className={"yg-lc-sum" + (short ? " solo" : "")}><h2><Icon name="target" />{t.sum}</h2><Notes text={tx(P.short, lang)} lang={lang} /></section>}
          <div className="yg-st-art-nav">
            {pi > 0 && <button className="yg-st-nb" onClick={() => to(pi - 1)}><small>{t.prev}</small><b>{tx(L.parts[pi - 1].title, lang)}</b></button>}
            {pi < L.parts.length - 1 && <button className="yg-st-nb r" onClick={() => to(pi + 1)}><small>{t.next}</small><b>{tx(L.parts[pi + 1].title, lang)}</b></button>}
            {pi === L.parts.length - 1 && L.questions.length > 0 && (
              <button className="yg-st-check" onClick={() => go(`/courses/${id}/quiz/${n + 1}`, "push")}>
                <span className="yg-st-tool-ic"><Icon name="list-checks" /></span>
                <span className="yg-st-tool-tx"><b>{t.check}</b><small>{lang === "en" ? `${L.questions.length} questions` : qWord(L.questions.length)}</small></span>
                <Icon name="arrow-right" className="yg-st-chev" />
              </button>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
