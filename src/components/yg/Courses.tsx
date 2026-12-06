"use client";

import CourseLink from "@/app/events/courses/kt-m094/CourseLink";
import Link from "next/link";
import { useYgStore } from "@/store/useYgStore";
import { COURSES, SCHEDULE_ORDER, type CourseKey } from "@/lib/yg/data";
import { plural } from "@/lib/yg/time";
import { Icon } from "./Icon";
import { spotMove } from "./fx";
import { useBack, useDeadlines, useYg } from "./state";

function useCourses() {
  const { list } = useDeadlines();
  const elective = useYgStore((s) => s.elective) ?? "te";
  const order = useYgStore((s) => s.prefs.order);
  const keys: CourseKey[] = [...SCHEDULE_ORDER, elective];
  if (order === "abc") keys.sort((a, b) => COURSES[a].name.localeCompare(COURSES[b].name));
  return keys.map((ck) => {
    const C = COURSES[ck];
    const n = list.filter((x) => !x.done && x.course === ck).length;
    return { key: ck, code: C.code, name: C.name, teachers: C.teachers, color: C.color, tint: `color-mix(in srgb, ${C.color} 14%, transparent)`,
      dl: n ? `${n} ${plural(n, "дедлайн", "дедлайна", "дедлайнов")}` : "" };
  });
}

export function Courses() {
  const { isMob, go, loading } = useYg();
  const courses = useCourses();

  if (isMob) {
    return <>
      <header className="ym-hd"><div><h1>Курсы</h1><p>{courses.length} курсов</p></div></header>
      <Link className="yg-library-link" href="/events">Экзамены и конспекты <Icon name="caret-right" /></Link>
      <CourseLink className="yg-library-link" />
      {loading ? <div className="ym-sk-wrap">{[1, 2, 3, 4, 5].map((k) => <div key={k} className="ym-sk-crs"><i className="ym-sk" style={{ width: 44, height: 22 }} /><i className="ym-sk" style={{ width: "70%" }} /><i className="ym-sk" style={{ width: "46%" }} /></div>)}</div> : (
        <div className="ym-fade ym-list">
          {courses.map((c) => (
            <button key={c.key} className="ym-crs" onClick={() => go("/courses/" + c.key, "push")} style={{ ["--c" as string]: c.color }}>
              <span className="ym-crs-top"><span className="ym-code">{c.code}</span>{c.dl && <span className="ym-crs-dl">{c.dl}</span>}</span>
              <b>{c.name}</b><small>{c.teachers}</small>
            </button>
          ))}
        </div>
      )}
    </>;
  }

  return <>
    <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>Курсы</h1>
    <p style={{ margin: "6px 0 0", fontFamily: "var(--yg-mono)", fontSize: 13, color: "#8B8B93" }}>Текущий семестр · {courses.length} курсов</p>
    <Link className="yg-library-link" href="/events">Экзамены и конспекты <Icon name="caret-right" /></Link>
    <CourseLink className="yg-library-link" />
    <div className="yg-crs-grid">
      {courses.map((c) => (
        <button key={c.key} className="yg-crs-card" onClick={() => go("/courses/" + c.key)} onMouseMove={spotMove} style={{ ["--c" as string]: c.color }}>
          <span className="yg-crs-top">
            <span className="yg-crs-code" style={{ background: c.tint }}>{c.code}</span>
            {c.dl && <span className="yg-crs-dl">{c.dl}</span>}
          </span>
          <span className="yg-crs-name">{c.name}</span>
          <span className="yg-crs-t">{c.teachers}</span>
        </button>
      ))}
    </div>
  </>;
}

/** Страница курса. Материалов пока нет — спокойная заглушка до подключения конспектов и тестов. */
export function CourseView({ id }: { id: CourseKey }) {
  const { isMob, go } = useYg();
  useBack(() => go("/courses", "pop"));
  const C = COURSES[id];
  const empty = (
    <div className="yg-soon" style={{ ["--c" as string]: C.color }}>
      <div className="yg-soon-art" aria-hidden="true">
        <span className="yg-soon-sheet s3" /><span className="yg-soon-sheet s2" />
        <span className="yg-soon-sheet s1"><Icon name="book-open-text" /><i /><i /><i /></span>
      </div>
      <b>Здесь пока ничего нет</b>
      <span>Конспекты и тесты появятся позже</span>
    </div>
  );
  if (isMob) return <>
    <button className="ym-back" onClick={() => go("/courses", "pop")}><Icon name="caret-left" />Курсы</button>
    <header className="ym-hd ym-hd-c"><span className="ym-code" style={{ ["--c" as string]: C.color }}>{C.code}</span><div><h1>{C.name}</h1><p>{C.teachers}</p></div></header>
    {empty}
  </>;
  return <>
    <button className="yg-crs-back" onClick={() => go("/courses")}><Icon name="caret-left" />Курсы</button>
    <header className="yg-crs-head">
      <span className="yg-crs-code big" style={{ ["--c" as string]: C.color, background: `color-mix(in srgb, ${C.color} 14%, transparent)` }}>{C.code}</span>
      <div><h1>{C.name}</h1><p>{C.teachers}</p></div>
    </header>
    {empty}
  </>;
}
