"use client";

import { validEventAppearance, type EventAppearance } from "@/lib/eventAppearance";
import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  CATEGORIES,
  DEFAULT_GOALS,
  DEFAULT_MOOD,
  dateKey,
  xpForAction,
  type Action,
  type CategoryKey,
  type DailyMood,
  type EnergyLevel,
  type GoalWeights,
  type StatKey,
} from "@/lib/domain";
import { emptyHistory, type HistorySignals } from "@/lib/recommendation";
import { levelForXp } from "@/lib/leveling";
import { categorizeTodo, TODO_PRIORITY_XP } from "@/lib/todoCategory";
import { addSample } from "@/lib/durations";
/** Список «Что нового» убран вместе со старым интерфейсом; поле seenFeatures осталось ради совместимости синхронизации. */
const ALL_FEATURE_IDS: string[] = [];
import { DEFAULT_NOTIFY, type NotifyPrefs } from "@/lib/notifyPlan";

/* ────────────────────────  Типы  ──────────────────────── */

/** Действие, принятое пользователем в план дня. */
export interface PlannedTask {
  /** уникальный id принятия (одно действие можно брать в разные дни) */
  id: string;
  actionId: string;
  /** снимок действия — план не ломается, если пул изменится */
  snapshot: Action;
  xp: number;
  date: string; // YYYY-MM-DD
  completed: boolean;
  acceptedAt: number;
  completedAt: number | null;
  /** сколько мс заняло выполнение — от взятия в план до галочки */
  durationMs?: number;
}

export type Stats = Record<StatKey, number>;

/** Сколько задач в день считается «днём выполненным» по умолчанию. */
export const DAILY_GOAL = 2;

/* ────────────────────────  Челленджи  ──────────────────────── */

/**
 * Челлендж — ежедневное обязательство на N дней, у которого есть уровни.
 *
 * Отличие от цели (Quest): цель — «сделай N действий за месяц, когда
 * получится». Челлендж — «делай это КАЖДЫЙ день», и день оценивается
 * по порогам: дотянул до жёлтого или до зелёного.
 */
export interface ChallengeSet {
  /** в какой части дня делать подход */
  slot: "morning" | "afternoon" | "evening";
  /** сколько за подход */
  reps: number;
}

export interface Challenge {
  id: string;
  title: string;
  /** что считаем: «задач», «отжиманий» */
  unit: string;
  stat: StatKey;
  /** порог жёлтого дня */
  yellow: number;
  /** порог зелёного дня */
  green: number;
  /** подходы по времени суток (если челлендж разбит на части) */
  sets?: ChallengeSet[];
  /** сколько дней длится */
  days: number;
  /** дата старта, YYYY-MM-DD */
  startDate: string;
  /** сделано по дням: YYYY-MM-DD → количество */
  log: Record<string, number>;
}

export type DayLevel = "none" | "yellow" | "green";

/** Уровень дня по одному челленджу. */
export function challengeDayLevel(c: Challenge, day: string): DayLevel {
  const n = c.log[day] ?? 0;
  if (n >= c.green) return "green";
  if (n >= c.yellow) return "yellow";
  return "none";
}

/** Итоговый уровень дня: зелёный, только если все челленджи зелёные. */
export function dayLevel(challenges: Challenge[], day: string): DayLevel {
  const active = challenges.filter((c) => isChallengeActive(c, day));
  if (active.length === 0) return "none";
  const levels = active.map((c) => challengeDayLevel(c, day));
  if (levels.every((l) => l === "green")) return "green";
  if (levels.some((l) => l !== "none")) return "yellow";
  return "none";
}

/** Идёт ли челлендж в этот день (в пределах своего срока). */
export function isChallengeActive(c: Challenge, day: string): boolean {
  if (day < c.startDate) return false;
  const end = new Date(`${c.startDate}T00:00:00`);
  end.setDate(end.getDate() + c.days - 1);
  return day <= dateKey(end);
}

/** Сколько дней челленджа осталось. */
export function challengeDaysLeft(c: Challenge, today = dateKey()): number {
  const end = new Date(`${c.startDate}T00:00:00`);
  end.setDate(end.getDate() + c.days - 1);
  return daysLeft(dateKey(end), today);
}

/* ────────────────────────  Задачи пользователя (To-Do)  ──────────────────────── */

/**
 * Задача — то, что человек завёл сам, в отличие от карточек колоды,
 * которые предлагает движок. Здесь привычный тудушный набор: приоритет,
 * день, час, длительность, подзадачи, заметка, повтор.
 *
 * Повторяющаяся задача НЕ размножается копиями на каждый день — она одна,
 * а выполнение отмечается в doneDays. Иначе через год в сторе лежали бы
 * сотни строк одной и той же привычки.
 */
export type TodoPriority = "low" | "normal" | "high";

export type RepeatKind = "daily" | "weekdays" | "weekends" | "weekly" | "everyOther";

export interface TodoRepeat {
  kind: RepeatKind;
  /** для weekly: день недели 0..6 (0 — воскресенье) */
  weekday?: number;
}

/** Сколько суток между `day` и якорной датой задачи. */
function daysFromAnchor(anchor: string, day: string): number {
  const a = Date.parse(`${anchor}T00:00:00Z`);
  const d = Date.parse(`${day}T00:00:00Z`);
  return Math.round((d - a) / 86_400_000);
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Todo {
  id: string;
  title: string;
  note?: string;
  /** день задачи (для повторяющихся — день создания) */
  date: string;
  /** час 0..23, если привязана ко времени */
  hour?: number;
  /** минута начала внутри часа (0/10/20/30/40/50) */
  minute?: number;
  /** сколько минут закладываем */
  duration?: number;
  priority: TodoPriority;
  subtasks: Subtask[];
  repeat?: TodoRepeat;
  /** выполнение разовой задачи */
  done: boolean;
  /** для повторяющихся: дни, в которые выполнено */
  doneDays: string[];
  /**
   * Откуда задача взялась. "lms" — событие из календаря университета
   * (дедлайн или attendance). Attendance занимает время в плане,
   * а сроки сдачи выводятся отдельно; см. isLmsDeadline.
   */
  source?: "lms";
  /**
   * Дни, в которые повторяющаяся задача отменена. Пару могут снять на одной
   * неделе, и до сих пор выбора не было: либо терпеть её в плане, либо
   * удалить весь повтор вместе с историей выполнений.
   */
  skipDays?: string[];
  createdAt: number;
  completedAt: number | null;
}

/** Показывать ли задачу в этот день. */
/** Соседний день в формате YYYY-MM-DD. */
function shiftKey(key: string, delta: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y!, m! - 1, d! + delta);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function isTodoOnDay(t: Todo, day: string): boolean {
  if (!t.repeat) return t.date === day;
  if (day < t.date) return false; // до создания повтора не показываем
  if (t.skipDays?.includes(day)) return false; // занятие отменили именно в этот день
  const wd = new Date(`${day}T00:00:00`).getDay();
  switch (t.repeat.kind) {
    case "daily":
      return true;
    case "weekdays":
      return wd >= 1 && wd <= 5;
    case "weekends":
      return wd === 0 || wd === 6;
    case "weekly":
      return (
        wd === (t.repeat.weekday ?? new Date(`${t.date}T00:00:00`).getDay())
      );
    // Через день. Считается от date задачи как от якоря, а НЕ по чётности
    // числа: чётность ломается на стыке 31-дневных месяцев (31 октября и
    // 1 ноября оба нечётные — вышло бы два дня подряд). Разбор дат в UTC
    // по той же причине — переход на летнее время делает сутки 23- или
    // 25-часовыми, и деление на 86400000 в локальной зоне сбоило бы.
    case "everyOther":
      return daysFromAnchor(t.date, day) % 2 === 0;
  }
}

/** Выполнена ли задача в конкретный день. */
export function isTodoDone(t: Todo, day: string): boolean {
  return t.repeat ? t.doneDays.includes(day) : t.done;
}

/** Просрочена ли разовая задача. */
export function isTodoOverdue(t: Todo, today = dateKey()): boolean {
  return !t.repeat && !t.done && t.date < today;
}

export const PRIORITY_LABEL: Record<TodoPriority, string> = {
  high: "Важно",
  normal: "Обычная",
  low: "Потом",
};

/** Цвет по приоритету — общий для TodoList и TimelineSchedule, чтобы задача
 * выглядела одинаково в списке и на почасовой шкале. */
export const PRIORITY_COLOR: Record<TodoPriority, string> = {
  high: "var(--color-strength)",
  normal: "var(--color-intelligence)",
  low: "var(--color-muted)",
};

export const REPEAT_LABEL: Record<RepeatKind, string> = {
  daily: "каждый день",
  weekdays: "по будням",
  weekends: "по выходным",
  weekly: "раз в неделю",
  everyOther: "через день",
};

/* ────────────────────────  Заморозка стрика  ──────────────────────── */

/**
 * Один пропущенный день не должен обнулять месяц работы — иначе человек
 * решает «всё равно уже сломал» и уходит навсегда. Заморозка закрывает
 * пропуск автоматически, если стрик реально был.
 */
export const FREEZES_PER_MONTH = 2;

export interface FreezeState {
  /** сколько заморозок осталось в этом месяце */
  left: number;
  /** дни (YYYY-MM-DD), закрытые заморозкой */
  days: string[];
  /** месяц последнего пополнения, YYYY-MM */
  refilled: string;
}

export function monthKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/* ────────────────────────  Цели с горизонтом  ──────────────────────── */

/**
 * Цель — это не «приоритет стата», а конкретное обещание себе с датой:
 * «20 действий на силу до 1 сентября». Приоритеты говорят движку, что
 * тебе интересно; цель говорит, к чему ты идёшь и сколько осталось.
 */
export interface Quest {
  id: string;
  title: string;
  stat: StatKey;
  /** сколько действий нужно закрыть */
  target: number;
  /** дедлайн, YYYY-MM-DD */
  deadline: string;
  /** с какого момента считаем прогресс */
  createdAt: number;
}

/** Итог дня — короткая рефлексия, которая заодно кормит движок. */
export interface DayRetro {
  /** 1..5 — как прошёл день */
  score: number;
  note?: string;
}

/**
 * Прогресс цели считается ИЗ плана, а не хранится отдельным счётчиком:
 * так он не разъедется с реальностью при отмене выполнения или синхронизации.
 */
export function questProgress(q: Quest, plan: PlannedTask[]): number {
  return plan.filter(
    (t) =>
      t.completed &&
      CATEGORIES[t.snapshot.category].stat === q.stat &&
      (t.completedAt ?? t.acceptedAt) >= q.createdAt,
  ).length;
}

/** Сколько дней осталось до дедлайна (0 — сегодня последний). */
export function daysLeft(deadline: string, today = dateKey()): number {
  const a = new Date(`${today}T00:00:00`);
  const b = new Date(`${deadline}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 864e5);
}

export function isQuestDone(q: Quest, plan: PlannedTask[]): boolean {
  return questProgress(q, plan) >= q.target;
}

/**
 * Приоритеты с учётом активных целей.
 *
 * Цель без влияния на колоду — просто счётчик. Здесь она поднимает вес
 * своего стата, причём тем сильнее, чем ближе дедлайн и чем больше
 * отставание: за три дня до срока с половиной невыполненного движок
 * начнёт настойчиво подкидывать нужное.
 */
export function effectiveGoals(
  goals: GoalWeights,
  quests: Quest[],
  plan: PlannedTask[],
  today = dateKey(),
): GoalWeights {
  const out = { ...goals };
  for (const q of quests) {
    const left = daysLeft(q.deadline, today);
    // NaN — битый дедлайн; `NaN < 0` = false, поэтому проверяем явно, иначе
    // pressure/pace станут NaN и отравят вес → score колоды → сортировка.
    if (!Number.isFinite(left) || left < 0) continue;
    const remaining = q.target - questProgress(q, plan);
    if (remaining <= 0) continue; // уже выполнена

    // сколько действий в день нужно, чтобы успеть
    const pace = remaining / Math.max(left + 1, 1);
    const pressure = Math.min(1, pace);

    // Интерполируем в ОСТАВШИЙСЯ запас, а не прибавляем фиксированную
    // величину: иначе при высоком базовом приоритете любая цель упирается
    // в потолок и срочная перестаёт отличаться от несрочной.
    const base = out[q.stat] ?? 0.5;
    out[q.stat] = base + (1 - base) * (0.3 + 0.7 * pressure);
  }
  return out;
}

interface UserState {
  name: string;
  createdAt: number;
  plan: PlannedTask[];
  customActions: Action[];
  goals: GoalWeights;
  moods: Record<string, DailyMood>;
  history: HistorySignals;
  seenLevel: number;
  lastCheckIn: string | null;
  /** прошёл ли первый запуск (онбординг) */
  onboarded: boolean;
  /** видел ли гайд «как это устроено» после онбординга */
  seenGuide: boolean;
  /** id возможностей, о которых человеку уже рассказали */
  seenFeatures: string[];
  /** последний день, за закрытие которого показали празднование */
  lastCelebratedDay: string | null;
  /** время последнего изменения (мс) — для кросс-девайс синхронизации (LWW) */
  updatedAt: number;
  /** заморозки стрика */
  freezes: FreezeState;
  /** цели с дедлайном */
  quests: Quest[];
  /** итоги дней: ключ — YYYY-MM-DD */
  retros: Record<string, DayRetro>;
  /** во сколько присылать утреннее напоминание (локальный час) */
  reminderHour: number;
  /** сколько действий в день считать нормой */
  dailyGoal: number;
  /** категории, которые не показывать в колоде */
  excludedCategories: CategoryKey[];
  /** true — колода собирается только из своих действий, встроенный пул не участвует */
  useOwnActionsOnly: boolean;
  /** ежедневные челленджи */
  challenges: Challenge[];
  /** сколько сил в разное время суток — энергия у людей не постоянна */
  energyProfile: Record<"morning" | "afternoon" | "evening", EnergyLevel>;
  /** id действий из пула, скрытых вручную */
  disabledActions: string[];
  /** почасовой план: день (YYYY-MM-DD) → час (0..23) → что делаю */
  schedule: Record<string, Record<string, string>>;
  /** собственные задачи пользователя */
  todos: Todo[];
  /** что и когда напоминать */
  notify: NotifyPrefs;
  eventAppearance?: EventAppearance;

  setEventAppearance: (appearance: EventAppearance) => void;
  setName: (name: string) => void;
  setGoal: (stat: StatKey, value: number) => void;
  setMood: (mood: Partial<DailyMood>) => void;
  completeCheckIn: () => void;
  completeOnboarding: () => void;
  completeGuide: () => void;
  markFeaturesSeen: (ids: string[]) => void;
  markDayCelebrated: (day: string) => void;
  acceptAction: (action: Action, date?: string) => void;
  rejectAction: (actionId: string) => void;
  markSeen: (actionIds: string[]) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  addCustomAction: (action: Action) => void;
  markSeenLevel: (level: number) => void;
  resetAll: () => void;
  /** сбросить локальный стор к чистым дефолтам без пометки «изменено» — для смены аккаунта в этом браузере, см. StateSync.tsx */
  hardResetLocal: () => void;
  /** пополнить заморозки, если начался новый месяц */
  refillFreezes: () => void;
  /** потратить заморозку на конкретный день */
  spendFreeze: (day: string) => void;
  addQuest: (q: Omit<Quest, "id" | "createdAt">) => void;
  removeQuest: (id: string) => void;
  setRetro: (day: string, retro: DayRetro) => void;
  setReminderHour: (hour: number) => void;
  setNotify: (patch: Partial<NotifyPrefs>) => void;
  setDailyGoal: (n: number) => void;
  toggleExcludedCategory: (c: CategoryKey) => void;
  setUseOwnActionsOnly: (value: boolean) => void;
  setSlotEnergy: (slot: "morning" | "afternoon" | "evening", e: EnergyLevel) => void;
  addChallenge: (c: Omit<Challenge, "id" | "log">) => void;
  removeChallenge: (id: string) => void;
  /** записать прогресс челленджа за день (delta может быть отрицательной) */
  logChallenge: (id: string, delta: number, day?: string) => void;
  toggleDisabledAction: (actionId: string) => void;
  setScheduleSlot: (day: string, hour: number, text: string) => void;
  clearScheduleDay: (day: string) => void;
  /** правка задачи плана из админки */
  updateTask: (id: string, patch: Partial<PlannedTask>) => void;
  /** добавить выполненное задним числом */
  addTaskForDay: (action: Action, day: string, completed: boolean) => void;
  addTodo: (t: Partial<Todo> & { title: string; date: string }) => void;
  updateTodo: (id: string, patch: Partial<Todo>) => void;
  removeTodo: (id: string) => void;
  /** отметить/снять выполнение в конкретный день */
  toggleTodo: (id: string, day: string) => void;
  /** отменить повторяющуюся задачу в один день (или вернуть её) */
  skipTodoDay: (id: string, day: string, skip: boolean) => void;
  /**
   * Разобрать просроченное одним действием: разовые задачи уезжают на
   * следующий день, повторяющиеся помечаются пропущенными в этот день.
   * Повтор переносить нельзя — его дата это якорь ритма, сдвиг сломал бы
   * весь график вперёд.
   */
  resolveOverdue: (ids: string[], day: string) => void;
  addSubtask: (todoId: string, title: string) => void;
  toggleSubtask: (todoId: string, subId: string) => void;
  removeSubtask: (todoId: string, subId: string) => void;
  /** перенести разовую задачу на другой день */
  moveTodo: (id: string, day: string) => void;
  /** вернуть только что удалённую (undo) */
  restoreTodo: (t: Todo) => void;
  /** заменить локальное состояние снимком с сервера (без bump updatedAt) */
  hydrateFromRemote: (data: SyncData) => void;
}

/** Persist-слой, который синхронизируется с сервером (== partialize). */
export interface SyncData {
  name: string;
  createdAt: number;
  plan: PlannedTask[];
  customActions: Action[];
  goals: GoalWeights;
  moods: Record<string, DailyMood>;
  history: HistorySignals;
  seenLevel: number;
  lastCheckIn: string | null;
  onboarded: boolean;
  seenGuide: boolean;
  /** id возможностей, о которых человеку уже рассказали */
  seenFeatures: string[];
  lastCelebratedDay: string | null;
  updatedAt: number;
  freezes: FreezeState;
  quests: Quest[];
  retros: Record<string, DayRetro>;
  reminderHour: number;
  dailyGoal: number;
  excludedCategories: CategoryKey[];
  useOwnActionsOnly: boolean;
  challenges: Challenge[];
  energyProfile: Record<"morning" | "afternoon" | "evening", EnergyLevel>;
  disabledActions: string[];
  schedule: Record<string, Record<string, string>>;
  todos: Todo[];
  notify: NotifyPrefs;
  eventAppearance?: EventAppearance;
}

/** Вытащить синхронизируемый снимок из состояния (источник правды для partialize). */
export function pickSync(s: SyncData): SyncData {
  return {
    freezes: s.freezes,
    quests: s.quests,
    retros: s.retros,
    reminderHour: s.reminderHour,
    dailyGoal: s.dailyGoal,
    excludedCategories: s.excludedCategories,
    useOwnActionsOnly: s.useOwnActionsOnly,
    challenges: s.challenges,
    energyProfile: s.energyProfile,
    disabledActions: s.disabledActions,
    schedule: s.schedule,
    todos: s.todos,
    notify: s.notify,
    ...(validEventAppearance(s.eventAppearance) ? { eventAppearance: s.eventAppearance } : {}),
    name: s.name,
    createdAt: s.createdAt,
    plan: s.plan,
    customActions: s.customActions,
    goals: s.goals,
    moods: s.moods,
    history: s.history,
    seenLevel: s.seenLevel,
    lastCheckIn: s.lastCheckIn,
    onboarded: s.onboarded,
    seenGuide: s.seenGuide,
    seenFeatures: s.seenFeatures,
    lastCelebratedDay: s.lastCelebratedDay,
    updatedAt: s.updatedAt,
  };
}

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const initial = {
  eventAppearance: undefined as EventAppearance | undefined,
  name: "Странник",
  createdAt: Date.now(),
  plan: [] as PlannedTask[],
  customActions: [] as Action[],
  goals: { ...DEFAULT_GOALS },
  moods: {} as Record<string, DailyMood>,
  history: emptyHistory(),
  seenLevel: 1,
  lastCheckIn: null as string | null,
  onboarded: false,
  seenGuide: false,
  seenFeatures: [],
  lastCelebratedDay: null as string | null,
  // 0 намеренно: нетронутый/пустой стор всегда проигрывает LWW серверу,
  // чтобы пустое устройство не затёрло реальный прогресс аккаунта.
  // Первое же действие поднимет метку до Date.now() (см. touch).
  updatedAt: 0,
  freezes: {
    left: FREEZES_PER_MONTH,
    days: [] as string[],
    refilled: monthKey(),
  } as FreezeState,
  quests: [] as Quest[],
  retros: {} as Record<string, DayRetro>,
  // 7 утра: раннее напоминание работает лучше — день ещё не забрал внимание
  reminderHour: 7,
  dailyGoal: DAILY_GOAL,
  excludedCategories: [] as CategoryKey[],
  useOwnActionsOnly: true,
  challenges: [] as Challenge[],
  energyProfile: {
    morning: "low",
    afternoon: "medium",
    evening: "high",
  } as Record<"morning" | "afternoon" | "evening", EnergyLevel>,
  disabledActions: [] as string[],
  schedule: {} as Record<string, Record<string, string>>,
  todos: [] as Todo[],
  // Настройки уведомлений синхронизируются вместе с остальным состоянием:
  // человек выключил ночные напоминания на телефоне — на планшете тоже тихо.
  notify: { ...DEFAULT_NOTIFY } as NotifyPrefs,
};

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => {
      /**
       * Любая мутация состояния поднимает updatedAt — это метка «последнего
       * изменения», по которой сервер разрешает конфликты между устройствами.
       * Гидратация из localStorage/сервера идёт мимо touch и метку не сбивает.
       */
      const touch = (
        m:
          | Partial<UserState>
          | ((s: UserState) => Partial<UserState>),
      ) =>
        set((s) => {
          const patch = typeof m === "function" ? m(s) : m;
          // пустой патч — это но-оп; метку не двигаем, иначе каждое
          // открытие приложения гнало бы лишнюю синхронизацию
          if (Object.keys(patch).length === 0) return {};
          return { ...patch, updatedAt: Date.now() };
        });

      return {
      ...initial,

      setEventAppearance: (appearance) => { if (validEventAppearance(appearance)) touch({ eventAppearance: appearance }); },

      setName: (name) => touch({ name: name.trim() || "Странник" }),

      setGoal: (stat, value) =>
        touch((s) => ({
          goals: { ...s.goals, [stat]: Math.min(1, Math.max(0, value)) },
        })),

      setMood: (mood) =>
        touch((s) => {
          const k = dateKey();
          const prev = s.moods[k] ?? DEFAULT_MOOD;
          return { moods: { ...s.moods, [k]: { ...prev, ...mood } } };
        }),

      completeCheckIn: () => touch({ lastCheckIn: dateKey() }),

      completeOnboarding: () =>
        // новичку «что нового» не показываем: он всё это только что видел
        touch({ onboarded: true, seenFeatures: ALL_FEATURE_IDS }),

      completeGuide: () => touch({ seenGuide: true }),

      markFeaturesSeen: (ids) =>
        touch((s) => ({
          seenFeatures: [...new Set([...s.seenFeatures, ...ids])],
        })),

      markDayCelebrated: (day) => touch({ lastCelebratedDay: day }),

      /** Свайп вправо: действие уходит в план дня. */
      acceptAction: (action, date) =>
        touch((s) => {
          const d = date ?? dateKey();
          const cat = action.category;
          const cc = s.history.categoryCompletion[cat] ?? { taken: 0, done: 0 };
          return {
            plan: [
              {
                id: makeId(),
                actionId: action.id,
                snapshot: action,
                xp: xpForAction(action),
                date: d,
                completed: false,
                acceptedAt: Date.now(),
                completedAt: null,
              },
              ...s.plan,
            ],
            history: {
              ...s.history,
              accepted: {
                ...s.history.accepted,
                [action.id]: (s.history.accepted[action.id] ?? 0) + 1,
              },
              lastSeen: { ...s.history.lastSeen, [action.id]: Date.now() },
              categoryCompletion: {
                ...s.history.categoryCompletion,
                [cat]: { taken: cc.taken + 1, done: cc.done },
              },
            },
          };
        }),

      /** Свайп влево: «не сейчас» — движок понижает вес. */
      rejectAction: (actionId) =>
        touch((s) => ({
          history: {
            ...s.history,
            rejected: {
              ...s.history.rejected,
              [actionId]: (s.history.rejected[actionId] ?? 0) + 1,
            },
            lastSeen: { ...s.history.lastSeen, [actionId]: Date.now() },
          },
        })),

      markSeen: (actionIds) =>
        touch((s) => {
          const now = Date.now();
          const lastSeen = { ...s.history.lastSeen };
          for (const id of actionIds) lastSeen[id] = now;
          return { history: { ...s.history, lastSeen } };
        }),

      toggleTask: (id) =>
        touch((s) => {
          const task = s.plan.find((t) => t.id === id);
          if (!task) return {};
          const willComplete = !task.completed;
          const cat = task.snapshot.category;
          const stat = CATEGORIES[cat].stat;
          const cc = s.history.categoryCompletion[cat] ?? { taken: 1, done: 0 };
          const delta = willComplete ? 1 : -1;

          // Замер длительности берём только с ПЕРВОГО закрытия задачи.
          // Иначе снять и снова поставить галочку означало бы записать
          // ещё один замер — с временем, накрученным этими же кликами.
          const firstCompletion = willComplete && task.durationMs === undefined;
          const durations = firstCompletion
            ? {
                ...s.history.durations,
                [task.actionId]: addSample(
                  s.history.durations?.[task.actionId],
                  Date.now() - task.acceptedAt,
                ),
              }
            : s.history.durations;

          // Карточка из почасового плана (actionId «todo:<id>», см.
          // lib/planNow): «Сделал» ставит галочку в календаре, снятие —
          // убирает. Иначе план и колода расходились бы: в колоде сделано,
          // в календаре — нет. Префикс продублирован, а не импортирован:
          // planNow сам импортирует стор, вышел бы цикл.
          const todoId = task.actionId.startsWith("todo:")
            ? task.actionId.slice("todo:".length)
            : null;
          const todos = todoId
            ? s.todos.map((t) => {
                if (t.id !== todoId) return t;
                if (t.repeat) {
                  if (t.doneDays.includes(task.date) === willComplete) return t;
                  return {
                    ...t,
                    doneDays: willComplete
                      ? [...t.doneDays, task.date]
                      : t.doneDays.filter((d) => d !== task.date),
                  };
                }
                if (t.done === willComplete) return t;
                return { ...t, done: willComplete, completedAt: willComplete ? Date.now() : null };
              })
            : s.todos;

          return {
            todos,
            plan: s.plan.map((t) =>
              t.id === id
                ? {
                    ...t,
                    completed: willComplete,
                    completedAt: willComplete ? Date.now() : null,
                    // Замер пишем только с ПЕРВОГО закрытия и больше не трогаем:
                    // при снятии галочки НЕ сбрасываем в undefined, иначе цикл
                    // «поставил → снял → снова поставил» записал бы второй,
                    // раздутый замер (время накручено самими кликами).
                    durationMs:
                      willComplete && t.durationMs === undefined
                        ? Date.now() - t.acceptedAt
                        : t.durationMs,
                  }
                : t,
            ),
            history: {
              ...s.history,
              completed: {
                ...s.history.completed,
                [task.actionId]: Math.max(
                  0,
                  (s.history.completed[task.actionId] ?? 0) + delta,
                ),
              },
              statXp: {
                ...s.history.statXp,
                [stat]: Math.max(0, s.history.statXp[stat] + delta * task.xp),
              },
              categoryCompletion: {
                ...s.history.categoryCompletion,
                [cat]: {
                  taken: Math.max(cc.taken, 1),
                  done: Math.max(0, cc.done + delta),
                },
              },
              durations,
            },
          };
        }),

      removeTask: (id) =>
        touch((s) => ({ plan: s.plan.filter((t) => t.id !== id) })),

      addCustomAction: (action) =>
        touch((s) => ({ customActions: [action, ...s.customActions] })),

      markSeenLevel: (level) => touch({ seenLevel: level }),

      // Сброс — «начать заново», но онбординг проходить второй раз не заставляем.
      resetAll: () =>
        touch({
          ...initial,
          createdAt: Date.now(),
          onboarded: true,
          seenFeatures: ALL_FEATURE_IDS,
        }),

      // Не через touch: updatedAt должен остаться 0, иначе пустой стор
      // формально «новее» реального прогресса аккаунта, который вот-вот
      // приедет через pull() — и в LWW-сравнении победит пустышка.
      hardResetLocal: () => set(() => ({ ...initial, createdAt: Date.now() })),

      // Пополняем раз в календарный месяц. Историю использованных дней
      // не чистим — по ней считается стрик за прошлое.
      refillFreezes: () =>
        touch((s) => {
          const m = monthKey();
          if (s.freezes.refilled === m) return {};
          return {
            freezes: { ...s.freezes, left: FREEZES_PER_MONTH, refilled: m },
          };
        }),

      spendFreeze: (day) =>
        touch((s) => {
          if (s.freezes.left <= 0 || s.freezes.days.includes(day)) return {};
          return {
            freezes: {
              ...s.freezes,
              left: s.freezes.left - 1,
              days: [...s.freezes.days, day],
            },
          };
        }),

      addQuest: (q) =>
        touch((s) => ({
          quests: [
            ...s.quests,
            { ...q, id: makeId(), createdAt: Date.now() } as Quest,
          ],
        })),

      removeQuest: (id) =>
        touch((s) => ({ quests: s.quests.filter((q) => q.id !== id) })),

      setRetro: (day, retro) =>
        touch((s) => ({ retros: { ...s.retros, [day]: retro } })),

      setReminderHour: (hour) =>
        touch({ reminderHour: Math.min(23, Math.max(0, Math.round(hour))) }),

      setNotify: (patch) =>
        touch((s) => ({ notify: { ...s.notify, ...patch } })),

      setDailyGoal: (n) =>
        touch({ dailyGoal: Math.min(10, Math.max(1, Math.round(n))) }),

      toggleExcludedCategory: (c) =>
        touch((s) => ({
          excludedCategories: s.excludedCategories.includes(c)
            ? s.excludedCategories.filter((x) => x !== c)
            : [...s.excludedCategories, c],
        })),

      setUseOwnActionsOnly: (value) => touch({ useOwnActionsOnly: value }),

      setSlotEnergy: (slot, e) =>
        touch((s) => ({ energyProfile: { ...s.energyProfile, [slot]: e } })),

      addChallenge: (c) =>
        touch((s) => ({
          challenges: [...s.challenges, { ...c, id: makeId(), log: {} }],
        })),

      removeChallenge: (id) =>
        touch((s) => ({ challenges: s.challenges.filter((c) => c.id !== id) })),

      logChallenge: (id, delta, day) =>
        touch((s) => {
          const d = day ?? dateKey();
          return {
            challenges: s.challenges.map((c) =>
              c.id === id
                ? {
                    ...c,
                    log: {
                      ...c.log,
                      [d]: Math.max(0, (c.log[d] ?? 0) + delta),
                    },
                  }
                : c,
            ),
          };
        }),

      toggleDisabledAction: (actionId) =>
        touch((s) => ({
          disabledActions: s.disabledActions.includes(actionId)
            ? s.disabledActions.filter((x) => x !== actionId)
            : [...s.disabledActions, actionId],
        })),

      setScheduleSlot: (day, hour, text) =>
        touch((s) => {
          const dayMap = { ...(s.schedule[day] ?? {}) };
          const trimmed = text.trim();
          if (trimmed) dayMap[String(hour)] = trimmed;
          else delete dayMap[String(hour)];
          const schedule = { ...s.schedule };
          if (Object.keys(dayMap).length > 0) schedule[day] = dayMap;
          else delete schedule[day];
          return { schedule };
        }),

      clearScheduleDay: (day) =>
        touch((s) => {
          const schedule = { ...s.schedule };
          delete schedule[day];
          return { schedule };
        }),

      updateTask: (id, patch) =>
        touch((s) => ({
          plan: s.plan.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),

      addTaskForDay: (action, day, completed) =>
        touch((s) => ({
          plan: [
            {
              id: makeId(),
              actionId: action.id,
              snapshot: action,
              xp: xpForAction(action),
              date: day,
              completed,
              acceptedAt: Date.now(),
              completedAt: completed ? Date.now() : null,
            },
            ...s.plan,
          ],
        })),

      addTodo: (t) =>
        touch((s) => ({
          todos: [
            {
              id: makeId(),
              title: t.title.trim(),
              note: t.note,
              date: t.date,
              hour: t.hour,
              minute: t.minute,
              duration: t.duration,
              priority: t.priority ?? "normal",
              subtasks: t.subtasks ?? [],
              repeat: t.repeat,
              done: false,
              doneDays: [],
              createdAt: Date.now(),
              completedAt: null,
            },
            ...s.todos,
          ],
        })),

      updateTodo: (id, patch) =>
        touch((s) => ({
          todos: s.todos.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),

      removeTodo: (id) =>
        touch((s) => ({ todos: s.todos.filter((t) => t.id !== id) })),

      toggleTodo: (id, day) =>
        touch((s) => ({
          todos: s.todos.map((t) => {
            if (t.id !== id) return t;
            // у повторяющейся выполнение живёт по дням, у разовой — флагом
            if (t.repeat) {
              const has = t.doneDays.includes(day);
              return {
                ...t,
                doneDays: has
                  ? t.doneDays.filter((d) => d !== day)
                  : [...t.doneDays, day],
              };
            }
            const next = !t.done;
            return { ...t, done: next, completedAt: next ? Date.now() : null };
          }),
        })),

      skipTodoDay: (id, day, skip) =>
        touch((s) => ({
          todos: s.todos.map((t) => {
            if (t.id !== id) return t;
            const days = t.skipDays ?? [];
            return {
              ...t,
              skipDays: skip
                ? days.includes(day)
                  ? days
                  : [...days, day]
                : days.filter((d) => d !== day),
            };
          }),
        })),

      resolveOverdue: (ids, day) => {
        if (ids.length === 0) return;
        const next = shiftKey(day, 1);
        touch((s) => ({
          todos: s.todos.map((t) => {
            if (!ids.includes(t.id)) return t;
            if (t.repeat) {
              const days = t.skipDays ?? [];
              return days.includes(day) ? t : { ...t, skipDays: [...days, day] };
            }
            return { ...t, date: next };
          }),
        }));
      },

      addSubtask: (todoId, title) =>
        touch((s) => ({
          todos: s.todos.map((t) =>
            t.id === todoId
              ? {
                  ...t,
                  subtasks: [
                    ...t.subtasks,
                    { id: makeId(), title: title.trim(), done: false },
                  ],
                }
              : t,
          ),
        })),

      toggleSubtask: (todoId, subId) =>
        touch((s) => ({
          todos: s.todos.map((t) =>
            t.id === todoId
              ? {
                  ...t,
                  subtasks: t.subtasks.map((x) =>
                    x.id === subId ? { ...x, done: !x.done } : x,
                  ),
                }
              : t,
          ),
        })),

      removeSubtask: (todoId, subId) =>
        touch((s) => ({
          todos: s.todos.map((t) =>
            t.id === todoId
              ? { ...t, subtasks: t.subtasks.filter((x) => x.id !== subId) }
              : t,
          ),
        })),

      moveTodo: (id, day) =>
        touch((s) => ({
          todos: s.todos.map((t) => (t.id === id ? { ...t, date: day } : t)),
        })),

      restoreTodo: (t) => touch((s) => ({ todos: [t, ...s.todos] })),

      // Приходит с сервера. Бэкфилл обязателен: снимок мог прийти от клиента
      // старой версии без полей, добавленных позже (freezes, durations,
      // energyProfile…). Без него они станут undefined, а useStreak/goalMatch
      // читают их без защиты — белый экран. Миграция persist прикрывает только
      // путь из localStorage; серверный путь идёт мимо неё.
      hydrateFromRemote: (data) =>
        set((s) => {
          const d = pickSync(data);
          const arr = <T,>(v: unknown, fallback: T[]): T[] =>
            Array.isArray(v) ? (v as T[]) : fallback;
          const obj = <T,>(v: unknown, fallback: T): T =>
            v && typeof v === "object" ? (v as T) : fallback;
          return {
            ...d,
            eventAppearance: validEventAppearance(d.eventAppearance) ? d.eventAppearance : undefined,
            goals: { ...DEFAULT_GOALS, ...obj(d.goals, {}) },
            history: {
              ...emptyHistory(),
              ...obj(d.history, {}),
              durations: obj(d.history?.durations, {}),
            },
            freezes: {
              left: FREEZES_PER_MONTH,
              days: [],
              refilled: monthKey(),
              ...obj(d.freezes, {}),
            },
            energyProfile: {
              morning: "low" as EnergyLevel,
              afternoon: "medium" as EnergyLevel,
              evening: "high" as EnergyLevel,
              ...obj(d.energyProfile, {}),
            },
            notify: { ...DEFAULT_NOTIFY, ...obj(d.notify, {}) },
            plan: arr(d.plan, []),
            todos: arr(d.todos, []),
            challenges: arr(d.challenges, []),
            quests: arr(d.quests, []),
            customActions: arr(d.customActions, []),
            excludedCategories: arr(d.excludedCategories, []),
            useOwnActionsOnly:
              typeof d.useOwnActionsOnly === "boolean" ? d.useOwnActionsOnly : true,
            // старым снимкам без этого поля гайд не показываем, если у
            // аккаунта уже есть реальный прогресс — он не новичок
            seenGuide:
              typeof d.seenGuide === "boolean" ? d.seenGuide : hasProgress(d),
            disabledActions: arr(d.disabledActions, []),
            // Снимок без этого поля оставлял undefined, и любое сравнение с ним
            // давало «уровень вырос» — на экране всплывало поздравление с
            // уровнем, которого человек не получал.
            seenLevel: typeof d.seenLevel === "number" ? d.seenLevel : s.seenLevel,
            seenFeatures: arr(d.seenFeatures, []),
            moods: obj(d.moods, {}),
            retros: obj(d.retros, {}),
            schedule: obj(d.schedule, {}),
          };
        }),
      };
    },
    {
      name: "yeahdays-store",
      version: 13,
      /** Миграция со старых схем — данные не теряем. */
      migrate: (state, version) => {
        const old = (state ?? {}) as Record<string, unknown>;
        // updatedAt появился в v5, freezes — в v6, quests/retros — в v7.
        const withTs = (st: Record<string, unknown>): UserState => {
          const f = st.freezes as Partial<FreezeState> | undefined;
          const h = st.history as Partial<HistorySignals> | undefined;
          return {
            ...st,
            // durations появились в v12; у старых аккаунтов замеров нет,
            // и движок просто продолжит верить оценкам пула
            history: { ...emptyHistory(), ...h, durations: h?.durations ?? {} },
            quests: Array.isArray(st.quests) ? st.quests : [],
            retros:
              st.retros && typeof st.retros === "object" ? st.retros : {},
            reminderHour:
              typeof st.reminderHour === "number" ? st.reminderHour : 7,
            dailyGoal:
              typeof st.dailyGoal === "number" ? st.dailyGoal : DAILY_GOAL,
            excludedCategories: Array.isArray(st.excludedCategories)
              ? st.excludedCategories
              : [],
            useOwnActionsOnly:
              typeof st.useOwnActionsOnly === "boolean"
                ? st.useOwnActionsOnly
                : true,
            challenges: Array.isArray(st.challenges) ? st.challenges : [],
            energyProfile:
              st.energyProfile && typeof st.energyProfile === "object"
                ? st.energyProfile
                : { morning: "low", afternoon: "medium", evening: "high" },
            disabledActions: Array.isArray(st.disabledActions)
              ? st.disabledActions
              : [],
            schedule:
              st.schedule && typeof st.schedule === "object" ? st.schedule : {},
            todos: Array.isArray(st.todos) ? st.todos : [],
            // notify появился в v13: старым аккаунтам включаем всё по
            // умолчанию — они уже дали разрешение на уведомления осознанно
            notify: {
              ...DEFAULT_NOTIFY,
              ...(st.notify && typeof st.notify === "object"
                ? (st.notify as Partial<NotifyPrefs>)
                : {}),
            },
            // существующему аккаунту список показываем: он застал онбординг
            // без этих разделов
            seenFeatures: Array.isArray(st.seenFeatures) ? st.seenFeatures : [],
            // гайд «как это устроено» — не спамим тех, кто уже реально
            // пользуется приложением
            seenGuide:
              typeof st.seenGuide === "boolean"
                ? st.seenGuide
                : hasProgress(st as Partial<SyncData>),
            updatedAt:
              typeof st.updatedAt === "number"
                ? st.updatedAt
                : typeof st.createdAt === "number"
                  ? st.createdAt
                  : Date.now(),
            freezes: {
              left: typeof f?.left === "number" ? f.left : FREEZES_PER_MONTH,
              days: Array.isArray(f?.days) ? f.days : [],
              refilled: typeof f?.refilled === "string" ? f.refilled : monthKey(),
            },
          } as unknown as UserState;
        };

        if (version >= 12) return withTs(old);
        // v3/v4 (текущая схема plan[]) — добавляем недостающие поля.
        // Пользователь v3 уже в продукте → онбординг не показываем.
        if (version >= 3) {
          return withTs({
            ...old,
            onboarded: version >= 4 ? old.onboarded : true,
            lastCelebratedDay:
              typeof old.lastCelebratedDay === "string"
                ? old.lastCelebratedDay
                : null,
          });
        }
        // version < 3: старая схема tasks[] + 3 стата.
        const migrated: Record<string, unknown> = {
          ...initial,
          onboarded: true,
          name: typeof old.name === "string" ? old.name : initial.name,
          createdAt:
            typeof old.createdAt === "number" ? old.createdAt : Date.now(),
        };
        const oldTasks = Array.isArray(old.tasks) ? old.tasks : [];
        const CAT_MAP: Record<string, CategoryKey> = {
          body: "fitness",
          mind: "learning",
          discipline: "discipline",
        };
        migrated.plan = oldTasks.slice(0, 200).map((t) => {
          const o = t as Record<string, unknown>;
          const cat = CAT_MAP[String(o.category)] ?? "discipline";
          const snapshot: Action = {
            id: `legacy-${String(o.id)}`,
            title: String(o.title ?? "Задача"),
            why: "Перенесено из прошлой версии",
            category: cat,
            difficulty: 2,
            duration: 20,
            energy: "medium",
            timePreference: "any",
            impact: 3,
            custom: true,
          };
          return {
            id: String(o.id ?? makeId()),
            actionId: snapshot.id,
            snapshot,
            xp: typeof o.xp === "number" ? o.xp : 25,
            date: typeof o.dueDate === "string" ? o.dueDate : dateKey(),
            completed: Boolean(o.completed),
            acceptedAt:
              typeof o.createdAt === "number" ? o.createdAt : Date.now(),
            completedAt:
              typeof o.completedAt === "number" ? o.completedAt : null,
          };
        });
        return withTs(migrated);
      },
      partialize: (s) => pickSync(s),
    },
  ),
);

/**
 * Стрик с учётом заморозок — единая точка для всех экранов, чтобы
 * ни один не показывал «сырое» число без спасённых дней.
 */
export function useStreak(): number {
  const plan = useUserStore((s) => s.plan);
  const todos = useUserStore((s) => s.todos);
  const frozen = useUserStore((s) => s.freezes.days);
  return useMemo(() => selectStreak(plan, frozen, todos), [plan, frozen, todos]);
}

/** Лучший стрик за всё время, тоже с учётом заморозок. */
export function useBestStreak(): number {
  const plan = useUserStore((s) => s.plan);
  const todos = useUserStore((s) => s.todos);
  const frozen = useUserStore((s) => s.freezes.days);
  return useMemo(() => selectBestStreak(plan, frozen, todos), [plan, frozen, todos]);
}

/** Надёжное определение конца гидратации из localStorage. */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (useUserStore.persist.hasHydrated()) setHydrated(true);
    const unsub = useUserStore.persist.onFinishHydration(() =>
      setHydrated(true),
    );
    return unsub;
  }, []);
  return hydrated;
}

/* ────────────────────────  Селекторы  ──────────────────────── */

export function selectToday(plan: PlannedTask[], date = dateKey()) {
  return plan.filter((t) => t.date === date);
}

export function selectCompleted(plan: PlannedTask[]) {
  return plan.filter((t) => t.completed);
}

/**
 * Есть ли в снимке реальный прогресс — то, что человек НАРАБОТАЛ, а не то,
 * что записал онбординг. Нужно синхронизации: при входе на свежем устройстве
 * (прошёл онбординг → updatedAt свежий, но пусто) аккаунт с настоящей историей
 * не должен проиграть last-write-wins и быть затёртым пустышкой.
 */
export function hasProgress(s: Partial<SyncData>): boolean {
  if (validEventAppearance(s.eventAppearance)) return true;
  if (Array.isArray(s.plan) && s.plan.some((t) => t?.completed)) return true;
  if (Array.isArray(s.todos) && s.todos.length > 0) return true;
  if (Array.isArray(s.challenges) && s.challenges.length > 0) return true;
  if (Array.isArray(s.quests) && s.quests.length > 0) return true;
  const done = s.history?.completed;
  if (done && Object.values(done).some((n) => n > 0)) return true;
  return false;
}

// TODO_PRIORITY_XP переехал в @/lib/todoCategory — тот файл не клиентский
// ("use client" здесь мешает серверным роутам его импортировать), а этот
// стор и так уже импортирует categorizeTodo оттуда же.

/** Сколько раз задача засчитана выполненной: разовая — 0/1, повторяющаяся — по числу дней в doneDays. */
function todoCompletions(t: Todo): number {
  return t.repeat ? t.doneDays.length : t.done ? 1 : 0;
}

export function selectTodoXp(todos: Todo[]): number {
  return todos.reduce((sum, t) => sum + todoCompletions(t) * TODO_PRIORITY_XP[t.priority], 0);
}

export function selectTodoStats(todos: Todo[]): Stats {
  const stats: Stats = { strength: 0, intelligence: 0, wealth: 0, stability: 0, health: 0 };
  for (const t of todos) {
    const n = todoCompletions(t);
    if (!n) continue;
    // тот же алгоритм, что решает, какой стат/иконку показать на карточке
    // (см. lib/todoCategory.ts) — без этого стат на экране и начисленный
    // XP могли бы разойтись между собой.
    const stat = categorizeTodo(t.title).stat;
    stats[stat] += n * TODO_PRIORITY_XP[t.priority];
  }
  return stats;
}

export function selectTotalXp(plan: PlannedTask[], todos: Todo[] = []) {
  return selectCompleted(plan).reduce((sum, t) => sum + t.xp, 0) + selectTodoXp(todos);
}

export function selectStats(plan: PlannedTask[], todos: Todo[] = []): Stats {
  const stats: Stats = {
    strength: 0,
    intelligence: 0,
    wealth: 0,
    stability: 0,
    health: 0,
  };
  for (const t of plan) {
    if (!t.completed) continue;
    stats[CATEGORIES[t.snapshot.category].stat] += t.xp;
  }
  const todoStats = selectTodoStats(todos);
  for (const k of Object.keys(stats) as StatKey[]) stats[k] += todoStats[k];
  return stats;
}

export function selectLevel(plan: PlannedTask[], todos: Todo[] = []) {
  return levelForXp(selectTotalXp(plan, todos));
}

/**
 * Дни, в которые что-то реально закрыто — действие из колоды ИЛИ задача
 * календаря. Раньше стрик видел только план (действия), задачи календаря
 * на него не влияли вообще, хотя они точно так же дают XP — экран
 * просмотра задачи обещает "поможет стрику", и теперь это правда.
 */
export function selectActiveDays(plan: PlannedTask[], todos: Todo[] = []): Set<string> {
  const days = new Set<string>();
  for (const t of plan) if (t.completed) days.add(t.date);
  for (const t of todos) {
    if (t.repeat) {
      for (const d of t.doneDays) days.add(d);
    } else if (t.done) {
      days.add(t.date);
    }
  }
  return days;
}

/** Дни, засчитанные в стрик: реально закрытые + спасённые заморозкой. */
function streakDays(plan: PlannedTask[], frozen: string[] = [], todos: Todo[] = []): Set<string> {
  const days = selectActiveDays(plan, todos);
  for (const d of frozen) days.add(d);
  return days;
}

/**
 * Текущий стрик. Сегодняшний незакрытый день стрик не обнуляет —
 * иначе приложение наказывало бы за то, что ты открыл его утром.
 * Пропущенные дни, закрытые заморозкой, считаются активными.
 */
export function selectStreak(
  plan: PlannedTask[],
  frozen: string[] = [],
  todos: Todo[] = [],
): number {
  const days = streakDays(plan, frozen, todos);
  if (days.size === 0) return 0;
  const cursor = new Date();
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function selectBestStreak(
  plan: PlannedTask[],
  frozen: string[] = [],
  todos: Todo[] = [],
): number {
  const days = [...streakDays(plan, frozen, todos)].sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const d of days) {
    const cur = new Date(`${d}T00:00:00`);
    if (prev && Math.round((cur.getTime() - prev.getTime()) / 864e5) === 1) run++;
    else run = 1;
    best = Math.max(best, run);
    prev = cur;
  }
  return best;
}

export function selectCategoryXp(
  plan: PlannedTask[],
): Record<CategoryKey, number> {
  const out = {} as Record<CategoryKey, number>;
  for (const t of plan) {
    if (!t.completed) continue;
    const c = t.snapshot.category;
    out[c] = (out[c] ?? 0) + t.xp;
  }
  return out;
}

export function selectMood(
  moods: Record<string, DailyMood>,
  date = dateKey(),
): DailyMood {
  return moods[date] ?? DEFAULT_MOOD;
}

export function selectTodayActionIds(plan: PlannedTask[]): string[] {
  const d = dateKey();
  return plan.filter((t) => t.date === d).map((t) => t.actionId);
}
