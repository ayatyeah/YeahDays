"use client";

import CourseLink from "@/app/events/courses/kt-m094/CourseLink";
import Link from "next/link";
import { useYgStore } from "@/store/useYgStore";
import { COURSES, SCHEDULE_ORDER, type CourseKey } from "@/lib/yg/data";
import { plural } from "@/lib/yg/time";
import { Icon } from "./Icon";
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

  return <div className="yg-page">
    <header className={isMob ? "ym-hd" : "yg-courses-heading"}>
      <div><h1>Курсы</h1><p>Семестровые курсы и подготовка к экзаменам</p></div>
    </header>
    <Link className="yg-exams-card" href="/events">
      <span className="yg-exams-ic" aria-hidden="true"><Icon name="books" /></span>
      <span className="yg-exams-t"><span className="yg-exams-k">Библиотека</span><b>Экзамены и конспекты</b></span>
      <Icon name="caret-right" />
    </Link>
    {isMob && loading ? <div className="ym-sk-wrap">{courses.map(c => <div key={c.key} className="ym-sk-crs"><i className="ym-sk" /></div>)}</div> :
      <div className="yg-folder-grid">
        {courses.map(c => <button key={c.key} className="yg-course-folder" onClick={() => go("/courses/" + c.key, "push")} style={{ ["--c" as string]: c.color }}>
          <span className="yg-folder-code">{c.code}</span>
          <strong>{c.name}</strong><small>{c.teachers}</small>
          {c.dl && <small className="yg-folder-deadline">{c.dl}</small>}
        </button>)}
        <CourseLink className="yg-course-folder" />
      </div>}
  </div>;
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
