import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { boundedJson, allowedMutationOrigin } from "@/lib/requestSecurity";
import { mergeStudyProgress, normalizeStudyProgress } from "@/lib/studyProgress";
import { rateLimit } from "@/lib/rateLimit";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET() {
  const uid = (await auth())?.user?.id;
  if (!uid) return json({ error: "Нужен вход" }, 401);
  try { return json({ data: normalizeStudyProgress((await prisma.studyProgress.findUnique({ where: { userId: uid }, select: { data: true } }))?.data) }); }
  catch { return json({ error: "Прогресс временно недоступен" }, 503); }
}
export async function PUT(req: Request) {
  const uid = (await auth())?.user?.id;
  if (!uid) return json({ error: "Нужен вход" }, 401);
  if (!allowedMutationOrigin(req)) return json({ error: "Запрос отклонён" }, 403);
  if (!rateLimit(`study-progress:${uid}`, 60, 60_000)) return json({ error: "Подожди минуту" }, 429);
  const body = await boundedJson(req, 1_000_000).catch(() => null) as { data?: unknown } | null;
  if (!body?.data || typeof body.data !== "object" || Array.isArray(body.data)) return json({ error: "Некорректный прогресс" }, 400);
  try {
    const data = await prisma.$transaction(async tx => {
      // Lock an existing parent before first creation: concurrent Prisma upserts
      // with an empty update can otherwise race on the unique child key.
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${uid} FOR UPDATE`;
      await tx.studyProgress.upsert({ where: { userId: uid }, create: { userId: uid, data: {} }, update: {} });
      await tx.$queryRaw`SELECT "userId" FROM "StudyProgress" WHERE "userId" = ${uid} FOR UPDATE`;
      const row = await tx.studyProgress.findUniqueOrThrow({ where: { userId: uid } });
      const merged = mergeStudyProgress(row.data, body.data);
      await tx.studyProgress.update({ where: { userId: uid }, data: { data: merged as unknown as Prisma.InputJsonValue } });
      return merged;
    });
    return json({ data });
  } catch { return json({ error: "Не удалось сохранить прогресс" }, 503); }
}
