import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { reminderPrefs } from "@/lib/yg/reminders";
import { allowedMutationOrigin, boundedJson } from "@/lib/requestSecurity";
import { rateLimit } from "@/lib/rateLimit";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET() {
  const uid = (await auth())?.user?.id;
  if (!uid) return json({ error: "Нужен вход" }, 401);
  try { return json({ prefs: reminderPrefs((await prisma.user.findUniqueOrThrow({ where: { id: uid }, select: { ygReminders: true } })).ygReminders) }); }
  catch { return json({ error: "Не удалось загрузить напоминания" }, 503); }
}
export async function PUT(req: Request) {
  const uid = (await auth())?.user?.id;
  if (!uid) return json({ error: "Нужен вход" }, 401);
  if (!allowedMutationOrigin(req)) return json({ error: "Запрос отклонён" }, 403);
  if (!rateLimit(`reminder-settings:${uid}`, 60, 60_000)) return json({ error: "Подожди минуту" }, 429);
  const body = await boundedJson(req, 2000).catch(() => null) as { prefs?: unknown } | null;
  if (!body?.prefs || typeof body.prefs !== "object" || Array.isArray(body.prefs)) return json({ error: "Некорректные настройки" }, 400);
  const prefs = reminderPrefs(body.prefs);
  try {
    await prisma.$transaction(async tx => {
      // Serialize settings and queue cancellation for this account.
      await tx.user.update({ where: { id: uid }, data: { ygReminders: prefs as unknown as Prisma.InputJsonValue } });
      await tx.scheduledNotification.deleteMany({ where: { userId: uid, sentAt: null, ...(prefs.push ? { kind: { in: ["class", "deadline"] } } : {}) } });
    });
    return json({ prefs });
  } catch { return json({ error: "Не удалось сохранить напоминания" }, 503); }
}
