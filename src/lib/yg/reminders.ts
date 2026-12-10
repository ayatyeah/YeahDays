import { isLmsDeadline } from "@/lib/lmsEventKind";
export interface YgReminders {
  push: boolean;
  before: "off" | "5" | "10" | "15";
  teams: boolean;
  dl: { d3: boolean; d1: boolean; h3: boolean; h1: boolean };
  quiet: boolean;
}
export const DEFAULT_YG_REMINDERS: YgReminders = { push: true, before: "10", teams: true, dl: { d3: false, d1: true, h3: true, h1: false }, quiet: true };
export function reminderPrefs(raw: unknown): YgReminders {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<YgReminders>;
  const bool = (v: unknown, d: boolean) => typeof v === "boolean" ? v : d;
  return { push: bool(p.push, true), before: ["off", "5", "10", "15"].includes(p.before ?? "") ? p.before! : "10", teams: bool(p.teams, true), quiet: bool(p.quiet, true), dl: { d3: bool(p.dl?.d3, false), d1: bool(p.dl?.d1, true), h3: bool(p.dl?.h3, true), h1: bool(p.dl?.h1, false) } };
}
export function reminderLead(p: YgReminders, teams: boolean): number | null {
  if (!p.push) return null;
  return p.before === "off" ? teams && p.teams ? 10 : null : Number(p.before);
}
export function reminderQuiet(p: YgReminders) { return p.quiet ? { quietFrom: 23, quietTo: 8 } : { quietFrom: 0, quietTo: 0 }; }
export interface ReminderTodo { id: string; title: string; source?: string; date: string; hour?: number; minute?: number; done?: boolean; repeat?: unknown }
export function deadlineReminders(todos: readonly ReminderTodo[], prefs: YgReminders, tzOffset: number, now: number) {
  if (!prefs.push) return [];
  const offsets = { d3: 4320, d1: 1440, h3: 180, h1: 60 } as const;
  return todos.filter(t => !t.done && !t.repeat && isLmsDeadline(t)).flatMap(t => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return [];
    const [y, m, d] = t.date.split("-").map(Number);
    const due = Date.UTC(y, m - 1, d, t.hour ?? 23, t.minute ?? (t.hour === undefined ? 59 : 0)) + tzOffset * 60_000;
    return (Object.keys(offsets) as (keyof typeof offsets)[]).filter(k => prefs.dl[k]).flatMap(k => {
      const at = due - offsets[k] * 60_000;
      if (at <= now || at > now + 7 * 86400_000) return [];
      return [{ key: `deadline:${t.id}:${t.date}:${k}`, fireAt: new Date(at), title: "Приближается дедлайн", body: t.title.slice(0, 280), kind: "deadline", url: "/deadlines" }];
    });
  });
}
