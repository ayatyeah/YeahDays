"use client";

import Link from "next/link";
import { COURSES } from "@/lib/yg/data";
import { roomText } from "@/lib/yg/schedule";
import { clock } from "@/lib/yg/time";
import { Icon } from "./Icon";
import { SoonDeadlinesCard } from "./Side";
import { useWeek, useYg } from "./state";

/** Верх рабочего пространства: пары на сегодня, ближайшие дедлайны, экзамены. */
export function WorkspaceDesk() {
  const w = useWeek();
  const { openClass } = useYg();
  const bl = w.today <= 5 ? w.blocks(w.today) : [];
  const hol = w.today <= 5 ? w.holOf(w.today) : null;
  const mondayFirst = !bl.length && !hol && w.today === 6 ? w.blocks(0)[0] : null;
  return (
    <>
      <div className="yg-desk-grid">
        <section className="yg-side-card" aria-label="Сегодня">
          <div className="yg-desk-head">
            <span className="yg-side-k">Сегодня</span>
            <Link className="yg-desk-link" href="/schedule">
              Расписание
              <Icon name="arrow-right" />
            </Link>
          </div>
          {hol ? (
            <p className="yg-side-note">
              {hol.name} · пар нет
            </p>
          ) : bl.length ? (
            <div className="yg-desk-list">
              {bl.map((b) => {
                const C = COURSES[b.c];
                return (
                  <button
                    key={b.s}
                    type="button"
                    className="yg-desk-row"
                    onClick={() => openClass(w.today, b.s)}
                    style={{ ["--c" as string]: C.color }}
                  >
                    <span className="yg-desk-time">
                      {clock(b.s)}–{clock(b.e)}
                    </span>
                    <span className="yg-side-code">{C.code}</span>
                    <span className="yg-desk-name">{C.short}</span>
                    <span className="yg-desk-room">{roomText(b.room)}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="yg-side-note">
              Пар нет{mondayFirst ? ` · понедельник, ${clock(mondayFirst.s)}` : ""}
            </p>
          )}
        </section>
        <SoonDeadlinesCard title="Дедлайны" footerLabel="Все дедлайны" />
      </div>
      <Link className="yg-exams-card yg-desk-exams" href="/events">
        <span className="yg-exams-ic" aria-hidden="true">
          <Icon name="books" />
        </span>
        <span className="yg-exams-t">
          <span className="yg-exams-k">Библиотека</span>
          <b>Экзамены и конспекты</b>
        </span>
        <Icon name="caret-right" />
      </Link>
    </>
  );
}
