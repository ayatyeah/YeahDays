"use client";
import { useCopy } from "@/i18n/useCopy";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useYgStore } from "@/store/useYgStore";
import { useAccountElective } from "./electiveSync";
import { COURSES, type ElectiveKey } from "@/lib/yg/data";
import { dayBlocks, holidayOn, isLms, isTeams, kindEn, roomText, slotsFor, type Block } from "@/lib/yg/schedule";
import { DAYS_FULL, MON, addDays, clock, fmt, fmtLong, minutesOf, weekday } from "@/lib/yg/time";
import { Icon } from "./Icon";
import { dayWord } from "./YgFrame";
import { useDeadlines, useYg } from "./state";

interface NextPick {
  b: Block;
  wd: number;
  off: number;
  date: Date;
  current: boolean;
}

/** Ближайшая пара: текущая, иначе следующая сегодня или в ближайший учебный день. */
function nextPair(now: Date, elective: ElectiveKey | null, holPref: boolean): NextPick | null {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const today = weekday(now);
  const nowMin = minutesOf(now);
  const slots = slotsFor(elective);
  for (let off = 0; off <= 7; off++) {
    const wd = (today + off) % 7;
    if (wd > 5) continue;
    const date = addDays(start, off);
    if (holPref && holidayOn(date)) continue;
    const bl = dayBlocks(wd, slots);
    if (off === 0) {
      const cur = bl.find((b) => nowMin >= b.s && nowMin < b.e);
      if (cur) return { b: cur, wd, off, date, current: true };
      const nxt = bl.find((b) => b.s > nowMin);
      if (nxt) return { b: nxt, wd, off, date, current: false };
      continue;
    }
    if (bl.length) return { b: bl[0], wd, off, date, current: false };
  }
  return null;
}

export function NextClassCard() {
  const ygT = useCopy();
  const elective = useAccountElective();
  const holPref = useYgStore((s) => s.prefs.hol);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  const pick = nextPair(now, elective, holPref);
  if (!pick) return null;
  const { b, date, current } = pick;
  const C = COURSES[b.c];
  const nowMin = minutesOf(now);
  const pct = current ? Math.max(2, Math.min(100, Math.round(((nowMin - b.s) / (b.e - b.s)) * 100))) : 0;
  const count = current
    ? `идёт · осталось ${fmt(b.e - nowMin)}`
    : pick.off === 0
      ? `через ${fmt(b.s - nowMin)}`
      : `${DAYS_FULL[pick.wd].toLowerCase()}, ${date.getDate()} ${MON[date.getMonth()]} · через ${fmtLong(pick.off * 1440 + b.s - nowMin)}`;
  return (
    <section className="yg-side-card" aria-label={current ? ygT("Сейчас идёт пара") : ygT("Следующая пара")}>
      <div className="yg-side-k">{current ? ygT("Сейчас идёт") : ygT("Следующая пара")}</div>
      <div className="yg-side-course" style={{ ["--c" as string]: C.color }}>
        <span className="yg-side-code">{C.code}</span>
        <b>{C.name}</b>
      </div>
      <div className="yg-side-meta">
        <Icon name="clock" />
        <span>
          {clock(b.s)}–{clock(b.e)}
          <small>{kindEn(b.kind)}</small>
        </span>
      </div>
      <div className="yg-side-meta">
        {isTeams(b.room) ? <i className="yg-live" aria-hidden="true" /> : <Icon name={isLms(b.room) ? "laptop" : "map-pin"} />}
        <span>{roomText(b.room)}</span>
      </div>
      <div className="yg-side-count">{count}</div>
      {current && (
        <div className="yg-side-bar" aria-hidden="true">
          <i style={{ width: pct + "%" }} />
        </div>
      )}
    </section>
  );
}

/** 1–3 ближайших активных дедлайна; без LMS — строка про Moodle. */
export function SoonDeadlinesCard({ title = "Ближайший дедлайн", footerLabel = "Все дедлайны" }: { title?: string; footerLabel?: string }) {
  const ygT = useCopy();
  const { list } = useDeadlines();
  const { loading, now } = useYg();
  // Сначала то, что ещё впереди; просроченное — свежее вперёд, и только на оставшиеся места.
  const active = list
    .filter((x) => !x.done)
    .sort((a, b) => Number(a.rel < 0) - Number(b.rel < 0) || Math.abs(a.rel) - Math.abs(b.rel))
    .slice(0, 3);
  const noLms = !list.length && !loading;
  return (
    <section className="yg-side-card" aria-label={ygT(title)}>
      <div className="yg-side-head">
        <span className="yg-side-k">{ygT(title)}</span>
      </div>
      {noLms ? (
        <p className="yg-side-note">
          {ygT("Задания приходят из Moodle.")}{" "}<Link href="/settings?s=crs">{ygT("Подключить Moodle")}</Link>
        </p>
      ) : active.length ? (
        <ul className="yg-side-list">
          {active.map((x) => (
            <li key={x.id} className={"yg-side-item" + (x.rel < 0 ? " over" : "")} style={{ ["--c" as string]: x.color }}>
              <div className="yg-side-item-main">
                <b>{x.title}</b>
                <span>{x.courseLabel}</span>
              </div>
              <div className="yg-side-item-when">
                <span className="yg-dlr-pill">
                  <i />
                  <span>{x.rel < 0 ? `просрочено ${fmtLong(-x.rel)}` : `через ${fmtLong(x.rel)}`}</span>
                </span>
                <small>
                  {dayWord(x.due, now)} · {clock(x.due.getHours() * 60 + x.due.getMinutes())}
                </small>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="yg-side-note">{ygT("Ближайших дедлайнов нет")}</p>
      )}
      {!noLms && (
        <Link className="yg-side-link" href="/deadlines">
          {ygT(footerLabel)}
          <Icon name="arrow-right" />
        </Link>
      )}
    </section>
  );
}
