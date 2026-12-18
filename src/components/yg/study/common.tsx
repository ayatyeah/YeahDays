"use client";

import "./study.css";
import { Fragment } from "react";
import { COURSES, type CourseKey } from "@/lib/yg/data";
import { getMaterials, type CourseMaterials, type Text } from "@/lib/yg/study";
import { plural } from "@/lib/yg/time";
import { Icon } from "../Icon";
import { useBack, useYg } from "../state";

export const L4 = "ABCDEFGH";
export const lectureKey = (id: string, n: number) => `${id}:${n}`;
export const qWord = (n: number) => `${n} ${plural(n, "вопрос", "вопроса", "вопросов")}`;
export const tx = (t: Text | undefined, lang: "ru" | "en") => (t ? (lang === "en" && t.en ? t.en : t.ru) : "");

/** К началу страницы: на телефоне прокручивается не окно, а область .ym-sc. */
export const toTop = () => { document.querySelector(".ym-sc")?.scrollTo({ top: 0 }); window.scrollTo({ top: 0 }); };

/** Материалы курса для клиентских страниц (раздел выключен — null). */
export function useCourse(id: CourseKey): { m: CourseMaterials | null; C: (typeof COURSES)[CourseKey] } {
  return { m: getMaterials(id), C: COURSES[id] };
}

/** «Назад»: кнопка и свайп от края на телефоне. */
export function BackBtn({ href, label }: { href: string; label: string }) {
  const { go } = useYg();
  useBack(() => go(href, "pop"));
  return <button className="yg-st-back" onClick={() => go(href, "pop")}><Icon name="caret-left" />{label}</button>;
}

/** Строка конспекта: **жирный** → ключевой термин. */
function Inline({ s }: { s: string }) {
  return <>{s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x, i) => x.startsWith("**") ? <span key={i} className="yg-st-strong">{x.slice(2, -2)}</span> : <Fragment key={i}>{x}</Fragment>)}</>;
}

/** Мини-markdown конспекта: "## " заголовок, "- " пункт, "> " выделенный блок. */
export function Notes({ text }: { text: string }) {
  return <>{text.split("\n").filter(Boolean).map((ln, i) => {
    if (ln.startsWith("## ")) return <h3 key={i} className="yg-st-b h"><Inline s={ln.slice(3)} /></h3>;
    if (ln.startsWith("- ")) return <p key={i} className="yg-st-b li"><Inline s={ln.slice(2)} /></p>;
    if (ln.startsWith("> ")) return <p key={i} className="yg-st-b q"><Inline s={ln.slice(2)} /></p>;
    return <p key={i} className="yg-st-b"><Inline s={ln} /></p>;
  })}</>;
}

/** Подсветка совпадения поиска. */
export function Mark({ s, q }: { s: string; q: string }) {
  if (!q) return <>{s}</>;
  const i = s.toLowerCase().indexOf(q);
  if (i < 0) return <>{s}</>;
  return <>{s.slice(0, i)}<span className="yg-st-mark">{s.slice(i, i + q.length)}</span>{s.slice(i + q.length)}</>;
}
