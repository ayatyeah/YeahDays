"use client";
import { useCopy } from "@/i18n/useCopy";
import Link from "next/link";
import type { ReactNode } from "react";

import CourseLink from "@/app/events/courses/kt-m094/CourseLink";
import { useYgStore } from "@/store/useYgStore";
import { useAccountElective } from "./electiveSync";
import { COURSES, SCHEDULE_ORDER, type CourseKey } from "@/lib/yg/data";
import { plural } from "@/lib/yg/time";
import { Icon, SoftIcon } from "./Icon";
import { useBack, useDeadlines, useYg } from "./state";

function useCourses() {
  const ygT = useCopy();
  const { list } = useDeadlines();
  const elective = useAccountElective();
  const order = useYgStore((s) => s.prefs.order);
  const keys: CourseKey[] = [...SCHEDULE_ORDER, "ent"];
  if (elective === "te") keys.push(elective);
  if (order === "abc") keys.sort((a, b) => COURSES[a].name.localeCompare(COURSES[b].name));
  return keys.map((ck) => {
    const C = COURSES[ck];
    const n = list.filter((x) => !x.done && x.course === ck).length;
    return { key: ck, code: C.code, name: C.name, teachers: C.teachers, color: C.color, tint: `color-mix(in srgb, ${C.color} 14%, transparent)`,
      dl: n ? `${n} ${plural(n, ygT("дедлайн"), ygT("дедлайна"), ygT("дедлайнов"))}` : "" };
  });
}

export function Courses() {
  const ygT = useCopy();
  const { isMob, go, loading } = useYg();
  const courses = useCourses();

  return <div className="yg-page">
    <header className={isMob ? "ym-hd" : "yg-courses-heading"}>
      <div><h1>{ygT("Курсы")}</h1><p>{ygT("Семестровые курсы и подготовка к экзаменам")}</p></div>
    </header>
    <Link href="/courses/sqat/game" prefetch={false} className="yg-exams-card yg-game-card"><span className="yg-exams-ic"><SoftIcon name="game" /></span><span className="yg-exams-t"><span className="yg-exams-k">{ygT("Игра")}</span><b>SQAT Quest</b></span><Icon name="arrow-right" /></Link>
    <Link href="/map" className="yg-exams-card yg-game-card"><span className="yg-exams-ic"><Icon name="map-trifold" /></span><span className="yg-exams-t"><span className="yg-exams-k">{ygT("Главный корпус")}</span><b>{ygT("Карта корпуса")}</b></span><Icon name="arrow-right" /></Link>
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

export function CourseView({ id, children }: { id: CourseKey; children?: ReactNode }) {
  const ygT = useCopy();
  const { isMob, go } = useYg();
  useBack(() => go("/courses", "pop"));
  const C = COURSES[id];
  const content = children ?? (
    <div className="yg-soon" style={{ ["--c" as string]: C.color }}>
      <div className="yg-soon-art" aria-hidden="true">
        <span className="yg-soon-sheet s3" /><span className="yg-soon-sheet s2" />
        <span className="yg-soon-sheet s1"><Icon name="book-open-text" /><i /><i /><i /></span>
      </div>
      <b>{ygT("Здесь пока ничего нет")}</b>
      <span>{ygT("Конспекты и тесты появятся позже")}</span>
    </div>
  );
  if (isMob) return <>
    <button className="ym-back" onClick={() => go("/courses", "pop")}><Icon name="caret-left" />{ygT("Курсы")}</button>
    <header className="ym-hd ym-hd-c"><span className="ym-code" style={{ ["--c" as string]: C.color }}>{C.code}</span><div><h1>{C.name}</h1><p>{C.teachers}</p></div></header>
    {content}
  </>;
  return <>
    <button className="yg-crs-back" onClick={() => go("/courses")}><Icon name="caret-left" />{ygT("Курсы")}</button>
    <header className="yg-crs-head">
      <span className="yg-crs-code big" style={{ ["--c" as string]: C.color, background: `color-mix(in srgb, ${C.color} 14%, transparent)` }}>{C.code}</span>
      <div><h1>{C.name}</h1><p>{C.teachers}</p></div>
    </header>
    {content}
  </>;
}
