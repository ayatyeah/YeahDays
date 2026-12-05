/**
 * Web Push — серверная часть.
 *
 * Уведомления для трекера привычек — главный механизм возврата. Здесь
 * настройка VAPID, отправка и вежливая уборка мёртвых подписок.
 *
 * Ключи генерируются один раз (`npx web-push generate-vapid-keys`) и
 * живут в env. Без них модуль просто отключается — приложение работает,
 * уведомления молчат.
 */

import webpush from "web-push";
import { prisma } from "@/lib/db";
import { inQuietHours } from "@/lib/notifyPlan";

const PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const PRIVATE = process.env.VAPID_PRIVATE_KEY ?? "";
const CONTACT = process.env.VAPID_CONTACT ?? "mailto:noreply@yeahgrind.app";

export const pushConfigured = Boolean(PUBLIC && PRIVATE);

if (pushConfigured) {
  webpush.setVapidDetails(CONTACT, PUBLIC, PRIVATE);
}

export interface PushPayload {
  title: string;
  body: string;
  /** куда вести по клику */
  url?: string;
  tag?: string;
  /** task | todo | day — по типу service worker решает, какие кнопки показать */
  kind?: string;
  /** задача плана: с ней в уведомлении появляется кнопка «Сделал» */
  taskId?: string;
}

export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export type SendResult = "sent" | "expired" | "failed";

/**
 * Отправить одно уведомление.
 * 404/410 от push-сервиса означают, что подписка мертва (снесли приложение,
 * почистили данные) — такие надо удалять, а не долбить повторно.
 */
export async function sendPush(
  target: PushTarget,
  payload: PushPayload,
): Promise<SendResult> {
  if (!pushConfigured) return "failed";
  try {
    await webpush.sendNotification(
      {
        endpoint: target.endpoint,
        keys: { p256dh: target.p256dh, auth: target.auth },
      },
      JSON.stringify(payload),
      { TTL: 6 * 3600, timeout: 10_000 },
    );
    return "sent";
  } catch (e) {
    const code = (e as { statusCode?: number })?.statusCode;
    if (code === 404 || code === 410) return "expired";
    console.error("push failed:", code ?? e);
    return "failed";
  }
}

/**
 * Разослать одно уведомление СРАЗУ на все включённые подписки аккаунта —
 * в отличие от /api/push/dispatch (минутный крон, очередь ScheduledNotification),
 * это прямой путь без задержки: вызывающий код (например, голосовой
 * помощник) сам решает, что и когда сказать, здесь просто доставка.
 * Тихие часы всё равно уважаем — по локальному времени КАЖДОГО устройства
 * отдельно, тот же принцип, что и в dispatch.
 */
export async function sendPushToUser(
  userId: string,
  payload: PushPayload,
): Promise<{ sent: number; skipped: number; expired: number }> {
  if (!pushConfigured) return { sent: 0, skipped: 0, expired: 0 };

  const [subs, state] = await Promise.all([
    prisma.pushSubscription.findMany({ where: { userId, enabled: true } }),
    prisma.userState.findUnique({ where: { userId }, select: { data: true } }),
  ]);

  const notify = (state?.data as { notify?: { quietFrom?: number; quietTo?: number } } | null)
    ?.notify;
  const quietFrom = notify?.quietFrom ?? 23;
  const quietTo = notify?.quietTo ?? 7;

  let sent = 0;
  let skipped = 0;
  let expired = 0;

  for (const sub of subs) {
    if (inQuietHours(localHour(sub.tzOffset), quietFrom, quietTo)) {
      skipped++;
      continue;
    }
    const res = await sendPush({ endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth }, payload);
    if (res === "sent") sent++;
    else if (res === "expired") {
      await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
      expired++;
    } else {
      skipped++;
    }
  }

  return { sent, skipped, expired };
}

/* ────────────────────────  Когда слать  ──────────────────────── */

/**
 * Момент "сейчас" в виде Date, читаемый как локальное время пользователя
 * (по сдвигу часового пояса устройства в минутах, той же подписи, что
 * возвращает JS Date.getTimezoneOffset()).
 */
export function localNow(tzOffsetMinutes: number, now = new Date()): Date {
  // getTimezoneOffset() возвращает минуты, которые надо ПРИБАВИТЬ к локали,
  // чтобы получить UTC, поэтому знак инвертирован.
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const localMs = utcMs - tzOffsetMinutes * 60_000;
  return new Date(localMs);
}

/** Локальный час пользователя по сдвигу часового пояса (в минутах). */
export function localHour(tzOffsetMinutes: number, now = new Date()): number {
  return localNow(tzOffsetMinutes, now).getHours();
}

/** Локальная дата пользователя в формате YYYY-MM-DD. */
export function localDateKey(
  tzOffsetMinutes: number,
  now = new Date(),
): string {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const d = new Date(utcMs - tzOffsetMinutes * 60_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

/**
 * Час, в который человек реально закрывает действия.
 *
 * Смысл: не слать всем одинаково в 20:00, а попадать в то время, когда
 * этот конкретный человек обычно что-то делает. Нужна выборка — иначе
 * подстройка под шум сделает хуже дефолта.
 */
export function preferredHour(
  completionHours: number[],
  fallback: number,
): number {
  if (completionHours.length < 5) return fallback;
  const counts = new Map<number, number>();
  for (const h of completionHours) counts.set(h, (counts.get(h) ?? 0) + 1);
  let best = fallback;
  let bestN = 0;
  for (const [h, n] of counts) {
    if (n > bestN) {
      best = h;
      bestN = n;
    }
  }
  // напоминаем чуть раньше привычного времени, чтобы успел
  return Math.max(6, Math.min(23, best - 1));
}

