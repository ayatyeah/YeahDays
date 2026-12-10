/**
 * Отправка запланированных уведомлений. Зовётся встроенным планировщиком
 * (pushScheduler.ts) раз в минуту и маршрутом /api/push/dispatch.
 *
 * В отличие от утренней и вечерней рассылки (pushDigest.ts), которой хватает
 * часа, здесь нужна минута. Минутная сетка нужна, потому что
 * «время задачи вышло» в 14:37 — это про 14:37, а не «где-то во второй
 * половине дня».
 *
 * Пропущенные окна (крон не сработал, сервер перезапускался) добираются:
 * берём всё, чьё время наступило, но не старше GRACE — старое уведомление
 * бесполезно и выглядит как спам.
 */

import { isLmsDeadline } from "@/lib/lmsEventKind";
import { reminderPrefs, reminderLead, reminderQuiet, deadlineReminders } from "@/lib/yg/reminders";
import { ordinaryUsers } from "./ordinaryUsers";
import { COURSES, ELECTIVE_KEYS, type ElectiveKey } from "@/lib/yg/data";
import { dayBlocks, holidayOn, isLms, isTeams, roomText, slotsFor } from "@/lib/yg/schedule";
import { clock, weekday } from "@/lib/yg/time";
import { buildingOf } from "@/lib/yg/buildings";
import { prisma } from "@/lib/db";
import { sendPush, pushConfigured, localHour, localDateKey } from "@/lib/push";
import {
  DEFAULT_NOTIFY,
  inQuietHours,
  buildSchedule,
  type ActiveTaskInput,
  type TodoInput,
} from "@/lib/notifyPlan";

/** Насколько опоздавшее уведомление ещё имеет смысл показывать. */
const GRACE_MS = 10 * 60_000;
/** Потолок на один прогон — крон должен укладываться в минуту. */
const BATCH = 300;

interface NotifySnapshot {
  notify?: {
    daily?: boolean;
    tasks?: boolean;
    todos?: boolean;
    quietFrom?: number;
    quietTo?: number;
  };
}

/** Настройки уведомлений из снимка состояния — отдельной таблицы не заводим. */
function prefsOf(data: unknown) {
  const snap = (data ?? {}) as NotifySnapshot;
  return { ...DEFAULT_NOTIFY, ...(snap.notify ?? {}) };
}

/* ────────────────────────  Проактивное планирование  ────────────────────────
 *
 * До этого места расписание (ScheduledNotification) заполнял только браузер
 * (NotificationCenter → POST /api/push/schedule) на каждый ререндер. Если
 * вкладка ни разу не открывалась, очередь пуста и кроне нечего слать — ниже
 * тот же самый расчёт (buildSchedule из notifyPlan.ts), но по снимку
 * состояния в БД, без браузера. Только INSERT новых строк (createMany +
 * skipDuplicates): апдейт уже отправленных здесь не делаем намеренно — иначе
 * сброс sentAt на каждый минутный прогон кроном заново отправлял бы то, что
 * уже доставлено. Как только вкладка откроется, клиентский путь досчитает
 * точнее (учтёт правки) и обновит эти же строки по тому же ключу.
 */

interface TodoSnap {
  id: string;
  title: string;
  date: string;
  hour?: number;
  minute?: number;
  duration?: number;
  repeat?: { kind: string; weekday?: number };
  /** дни, в которые повтор отменён («Отменить в этот день») */
  skipDays?: string[];
  source?: string;
  done: boolean;
  doneDays: string[];
}

interface PlannedTaskSnap {
  id: string;
  snapshot?: { title?: string; duration?: number };
  date: string;
  completed: boolean;
  acceptedAt: number;
}

interface StateSnap {
  todos?: TodoSnap[];
  plan?: PlannedTaskSnap[];
}

/** Сколько суток между `day` и якорной датой задачи. Разбор в UTC: при
 *  переходе на летнее время сутки бывают 23- или 25-часовыми, и деление
 *  на 86400000 в локальной зоне давало бы сдвиг. */
function daysFromAnchor(anchor: string, day: string): number {
  const a = Date.parse(`${anchor}T00:00:00Z`);
  const d = Date.parse(`${day}T00:00:00Z`);
  return Math.round((d - a) / 86_400_000);
}

function isTodoOnDay(t: TodoSnap, day: string): boolean {
  if (!t.repeat) return t.date === day;
  // отменённая в этот день пара не должна звать на себя
  if (t.skipDays?.includes(day)) return false;
  if (day < t.date) return false;
  const wd = new Date(`${day}T00:00:00`).getDay();
  switch (t.repeat.kind) {
    case "daily":
      return true;
    case "weekdays":
      return wd >= 1 && wd <= 5;
    case "weekends":
      return wd === 0 || wd === 6;
    case "weekly":
      return wd === (t.repeat.weekday ?? new Date(`${t.date}T00:00:00`).getDay());
    // Через день — от date как от якоря, а не по чётности числа: чётность
    // ломается на стыке 31-дневных месяцев.
    case "everyOther":
      return daysFromAnchor(t.date, day) % 2 === 0;
    default:
      return false;
  }
}

function isTodoDone(t: TodoSnap, day: string): boolean {
  return t.repeat ? t.doneDays.includes(day) : t.done;
}

/**
 * Момент начала задачи в зоне пользователя. `tzOffset` — как у
 * Date.getTimezoneOffset() на его устройстве (для UTC+5 это −300), поэтому
 * локальное время = UTC − offset, и обратно: UTC = локальное + offset.
 * Раньше здесь сдвигались поля даты под зону сервера — с потерей минут и с
 * датой в ключе, не совпадавшей с клиентской (одно напоминание уходило в
 * очередь дважды).
 */
function todoStartAt(day: string, hour: number, minute: number, tzOffsetMinutes: number): number {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d, hour, minute, 0, 0) + tzOffsetMinutes * 60_000;
}

/** За 10 минут до каждой пары сегодня: «Скоро начнётся …» с кабинетом. */
function classReminders(elective: string | null, day: string, tzOffset: number, nowMs: number, settings?: unknown) {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (holidayOn(date)) return [];
  const el = ELECTIVE_KEYS.includes(elective as ElectiveKey) ? (elective as ElectiveKey) : null;
  const out: { key: string; fireAt: Date; title: string; body: string; url: string; kind: string }[] = [];
  const prefs = reminderPrefs(settings);
  for (const b of dayBlocks(weekday(date), slotsFor(el))) {
    const lead = reminderLead(prefs, isTeams(b.room));
    if (lead === null) continue;
    const at = todoStartAt(day, Math.floor(b.s / 60), b.s % 60, tzOffset) - lead * 60_000;
    if (at <= nowMs) continue;
    const C = COURSES[b.c];
    const where = isTeams(b.room) ? "онлайн в Teams" : isLms(b.room) ? "онлайн в LMS" : `каб. ${roomText(b.room)}${buildingOf(b.room) ? " · " + buildingOf(b.room)!.label : ""}`;
    out.push({
      key: `class:${day}:${b.s}`, fireAt: new Date(at), kind: "class", url: "/schedule",
      title: `Скоро начнётся ${C.name}`,
      body: `Через ${lead} мин, ${clock(b.s)} — ${where}`,
    });
  }
  return out;
}

/** Досчитать и завести в очередь то, что ещё никто не запланировал. */
async function scheduleProactive(now: Date) {
  let after: string | undefined;
  let scheduled = 0;
  for (;;) {
    const users = await prisma.user.findMany({
      where: { ...ordinaryUsers, pushSubs: { some: { enabled: true } }, ...(after ? { id: { gt: after } } : {}) },
      orderBy: { id: "asc" }, take: 25,
      select: {
        id: true,
        pushSubs: { where: { enabled: true }, select: { tzOffset: true }, take: 1 },
        state: { select: { data: true } },
        ygElective: true,
        ygReminders: true,
      },
    });

    if (!users.length) break;
    after = users[users.length - 1].id;
    const rows: {
      userId: string;
      key: string;
      fireAt: Date;
      title: string;
      body: string;
      url: string;
      kind: string;
      taskId: string | null;
    }[] = [];

    for (const u of users) {
      try {
        const tzOffset = u.pushSubs[0]?.tzOffset ?? 0;
        const day = localDateKey(tzOffset, now);
        const data = (u.state?.data ?? {}) as StateSnap;
        const yg = reminderPrefs(u.ygReminders);
        if (!yg.push) continue;
        const prefs = prefsOf(u.state?.data);

        const plan = Array.isArray(data.plan) ? data.plan : [];
        const activeTask = plan.find((p) => p.date === day && !p.completed);
        const active: ActiveTaskInput | null = activeTask
          ? {
              id: activeTask.id,
              title: activeTask.snapshot?.title ?? "Задача",
              duration: activeTask.snapshot?.duration ?? 0,
              acceptedAt: activeTask.acceptedAt,
            }
          : null;

        const todosRaw = Array.isArray(data.todos) ? data.todos : [];
        const todos: TodoInput[] = todosRaw
          .filter(
            (t) => !(u.ygReminders && isLmsDeadline(t)) && typeof t.hour === "number" && isTodoOnDay(t, day) && !isTodoDone(t, day),
          )
          .map((t) => ({
            id: t.id,
            title: t.title,
            day,
            hour: t.hour as number,
            minute: t.minute ?? 0,
            duration: t.duration,
            startAt: todoStartAt(day, t.hour as number, t.minute ?? 0, tzOffset),
          }));

        for (const c of classReminders(u.ygElective, day, tzOffset, now.getTime(), u.ygReminders)) rows.push({ userId: u.id, ...c, taskId: null });

        if (u.ygReminders) for (const reminder of deadlineReminders(todosRaw, yg, tzOffset, now.getTime())) rows.push({ userId: u.id, ...reminder, taskId: null });
        if (!active && todos.length === 0) continue;

        // Тихие часы здесь не применяем: buildSchedule считает их по часам
        // сервера (UTC), и у человека в UTC+5 «23–7» превращались в 4–12 —
        // напоминание о паре в 9:00 уезжало на полдень. При отправке ниже
        // тихие часы проверяются по времени каждого устройства — этого хватает.
        const items = buildSchedule({
          active,
          todos,
          prefs: { ...prefs, quietFrom: 0, quietTo: 0 },
          now: now.getTime(),
        });
        for (const item of items) {
          rows.push({
            userId: u.id,
            key: item.key,
            fireAt: new Date(item.at),
            title: item.title,
            body: item.body,
            url: item.url,
            kind: item.kind,
            taskId: item.taskId ?? null,
          });
        }
      } catch (e) {
        console.error("scheduleProactive: skip user", u.id, e);
      }
    }

    if (rows.length) {
      const res = await prisma.scheduledNotification.createMany({ data: rows, skipDuplicates: true });
      scheduled += res.count;
    }
    if (users.length < 25) break;
  }
  return scheduled;
}

export async function runDispatch(now: Date = new Date()) {
  if (!pushConfigured) return { ok: false as const, reason: "VAPID keys not set" };

  let failed = 0;
  let sent = 0;
  let skipped = 0;
  let expired = 0;
  const scheduled = await scheduleProactive(now);

  // A transient failure is retried on a later tick, not repeatedly in this batch.
  const attempted: string[] = [];
  for (let processed = 0; processed < BATCH; processed += 25) {
    const due = await prisma.scheduledNotification.findMany({
      where: {
        user: ordinaryUsers,
        sentAt: null,
        ...(attempted.length ? { id: { notIn: attempted } } : {}),
        fireAt: { lte: now, gte: new Date(now.getTime() - GRACE_MS) },
      },
      orderBy: { fireAt: "asc" },
      take: Math.min(25, BATCH - processed),
      include: {
        user: {
          select: {
            state: { select: { data: true } },
            ygReminders: true,
            pushSubs: { where: { enabled: true } },
          },
        },
      },
    });

    for (const item of due) {
      attempted.push(item.id);
      const subs = item.user?.pushSubs ?? [];
      if (subs.length === 0) {
        // подписок нет — строка мертва, держать её незачем
        await prisma.scheduledNotification
          .delete({ where: { id: item.id } })
          .catch(() => {});
        skipped++;
        continue;
      }

      // Забираем строку себе ДО отправки: встроенный планировщик и внешний
      // крон могут выбрать одну и ту же строку в одну минуту, и тогда
      // «через 5 минут пара» приходило бы дважды. Кто первым проставил
      // sentAt, тот и шлёт.
      const claimed = await prisma.scheduledNotification.updateMany({
        where: { id: item.id, sentAt: null },
        data: { sentAt: now },
      });
      if (claimed.count === 0) continue;

      const yg = reminderPrefs(item.user?.ygReminders);
      const prefs = { ...prefsOf(item.user?.state?.data), ...(item.user?.ygReminders ? reminderQuiet(yg) : {}) };
      if (!yg.push) { skipped++; continue; }
      if (item.kind === "class" && yg.before === "off" && !yg.teams) { skipped++; continue; }
      // тип уведомления выключен уже после планирования — молчим
      if (
        (item.kind === "task" && !prefs.tasks) ||
        (item.kind === "todo" && !prefs.todos) ||
        (item.kind === "day" && !prefs.daily)
      ) {
        skipped++;
        continue;
      }

      let delivered = false;
      let retryableFailure = false;

      for (const sub of subs) {
        // тихие часы считаем по времени КОНКРЕТНОГО устройства: телефон и
        // ноутбук могут стоять в разных зонах
        if (
          inQuietHours(
            localHour(sub.tzOffset, now),
            prefs.quietFrom,
            prefs.quietTo,
          )
        ) {
          continue;
        }

        const res = await sendPush(
          { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
          {
            title: item.title,
            body: item.body,
            url: item.url,
            tag: item.key,
            kind: item.kind,
            taskId: item.taskId ?? undefined,
          },
        );

        if (res === "expired") {
          await prisma.pushSubscription
            .delete({ where: { id: sub.id } })
            .catch(() => {});
          expired++;
          continue;
        }
        if (res === "failed") { failed++; retryableFailure = true; }
        if (res === "sent") delivered = true;
      }

      // Do not replay successful deliveries to other devices. With the current
      // account-level queue we can retry safely only if no device accepted it.
      if (!delivered && retryableFailure) {
        await prisma.scheduledNotification.updateMany({
          where: { id: item.id, sentAt: now },
          data: { sentAt: null },
        });
      }
      if (delivered) sent++;
      else skipped++;
    }

    if (due.length < 25) break;
  }

  // Уборка старого — раз в прогон, дёшево и держит таблицу маленькой.
  await prisma.scheduledNotification.deleteMany({
    where: { fireAt: { lt: new Date(now.getTime() - 24 * 3600_000) } },
  });

  return { ok: failed === 0, failed, sent, skipped, expired, scheduled };
}
