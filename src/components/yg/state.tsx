"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { useUserStore } from "@/store/useUserStore";
import { useYgStore } from "@/store/useYgStore";
import { useAccountElective } from "./electiveSync";
import { toDeadlines, type Deadline } from "@/lib/yg/deadlines";
import { dayBlocks, holidayOn, slotsFor, weekMonday, type Block } from "@/lib/yg/schedule";
import type { Holiday } from "@/lib/yg/data";
import { addDays, minutesOf, weekday } from "@/lib/yg/time";

/** slide — переход «Плана» через View Transitions, своя анимация страницы не нужна. */
export type Anim = "tab" | "push" | "pop" | "slide";
export interface Zone {
  prev: (() => void) | null;
  next: (() => void) | null;
  /** Лента экранов (как «План»): получает свайп, когда зона дальше листать не может. */
  pager?: { move: (dx: number) => void; end: (dx: number) => void };
}

export interface YgCtx {
  isMob: boolean;
  now: Date;
  /** Скелетон, пока браузер читает локальные данные. */
  loading: boolean;
  toast: (text: string) => void;
  go: (href: string, anim?: Anim) => void;
  /** карточка пары: день 0–5 и начало в минутах */
  openClass: (day: number, start: number) => void;
  /** свайпы по зонам (день, вкладки дедлайнов) — только телефон */
  zones: React.MutableRefObject<Record<string, Zone>>;
  /** «сделано» по свайпу строки дедлайна */
  dlAct: React.MutableRefObject<Record<string, () => void>>;
  /** «назад» для свайпа от края */
  back: React.MutableRefObject<(() => void) | null>;
}

export const YgContext = createContext<YgCtx | null>(null);

export function useYg(): YgCtx {
  const v = useContext(YgContext);
  if (!v) throw new Error("useYg вне YgFrame");
  return v;
}

/** Страница сообщает, куда ведёт «назад» (свайп от левого края на телефоне). */
export function useBack(fn: (() => void) | null) {
  const { back } = useYg();
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  const has = !!fn;
  useEffect(() => {
    if (!has) return;
    back.current = () => ref.current?.();
    return () => { back.current = null; };
  }, [back, has]);
}

export interface Week {
  monday: Date;
  /** День недели ≥ 7 — та же неделя, но следующая: 7 — её понедельник. */
  /** 0–5 — день недели сегодня, 6 — воскресенье (показываем следующую неделю) */
  today: number;
  nowMin: number;
  dateOf: (d: number) => Date;
  holOf: (d: number) => Holiday | null;
  /** пары дня; в праздник — пусто */
  blocks: (d: number, split?: boolean) => Block[];
}

export function useWeek(): Week {
  const { now } = useYg();
  const elective = useAccountElective();
  const hol = useYgStore((s) => s.prefs.hol);
  const dayKey = now.toDateString();
  const nowMin = minutesOf(now);
  return useMemo(() => {
    const today = weekday(now);
    const monday = weekMonday(now);
    const slots = slotsFor(elective);
    const dateOf = (d: number) => addDays(monday, d);
    const holOf = (d: number) => (hol && d >= 0 && d % 7 <= 5 ? holidayOn(dateOf(d)) : null);
    const blocks = (d: number, split = false) => (holOf(d) ? [] : dayBlocks(d % 7, slots, split));
    return { monday, today, nowMin, dateOf, holOf, blocks };
    // now меняется каждые 30 с, но неделя пересчитывается только при смене дня
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey, nowMin, elective, hol]);
}

export interface DeadlineRow extends Deadline {
  /** минут до срока (меньше нуля — просрочен) */
  rel: number;
}

/** Дедлайны из задач аккаунта (их приносит синхронизация календаря LMS). */
export function useDeadlines() {
  const { now } = useYg();
  const todos = useUserStore((s) => s.todos);
  const toggleTodo = useUserStore((s) => s.toggleTodo);
  const minute = Math.floor(now.getTime() / 60000);
  const list = useMemo<DeadlineRow[]>(
    () => toDeadlines(todos).map((d) => ({ ...d, rel: Math.round((d.due.getTime() - minute * 60000) / 60000) })),
    [todos, minute],
  );
  const toggle = useCallback((d: Deadline) => toggleTodo(d.id, d.date), [toggleTodo]);
  return { list, toggle };
}
