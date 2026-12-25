"use client";

import "./study.css";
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

/** Подсветка совпадения поиска. */
export function Mark({ s, q }: { s: string; q: string }) {
  if (!q) return <>{s}</>;
  const i = s.toLowerCase().indexOf(q);
  if (i < 0) return <>{s}</>;
  return <>{s.slice(0, i)}<span className="yg-st-mark">{s.slice(i, i + q.length)}</span>{s.slice(i + q.length)}</>;
}
