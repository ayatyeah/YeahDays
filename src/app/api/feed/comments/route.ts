import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rateLimit";
import { allowedMutationOrigin, boundedJson } from "@/lib/requestSecurity";
import { blockedIds } from "@/lib/communityDb";
import { commentCursor, parseCommentCursor } from "@/lib/feedPagination";
import { feedCounts } from "@/lib/feedCounts";
import { FEED } from "@/lib/feed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IDS = new Set(FEED.map((f) => f.id));
const headers = { "Cache-Control": "private, no-store" };
const json = (v: unknown, status = 200) => Response.json(v, { status, headers });
// eslint-disable-next-line no-control-regex
const clean = (t: string) => t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‪-‮⁦-⁩]/g, "").replace(/\n{3,}/g, "\n\n").trim();

/** Комментарии к ролику, новые снизу; авторов из блока не показываем. */
export async function GET(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return json({ error: "Войди в аккаунт" }, 401);
  const params = new URL(req.url).searchParams;
  const itemId = params.get("item") ?? "";
  let cursor: ReturnType<typeof parseCommentCursor>;
  try { cursor = parseCommentCursor(params.get("cursor")); } catch { return json({ error: "Некорректная страница" }, 400); }
  if (!IDS.has(itemId)) return json({ error: "Ролик не найден" }, 400);
  try {
    const blocked = await blockedIds(userId);
    const where = { itemId, userId: { notIn: blocked } };
    const [rows, total] = await prisma.$transaction([
      prisma.feedComment.findMany({ where: { ...where, ...(cursor ? { OR: [ { createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: cursor.id } } ] } : {}) }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 31,
        select: { id: true, text: true, createdAt: true, userId: true, user: { select: { name: true, publicStats: { select: { name: true } } } } } }),
      prisma.feedComment.count({ where }),
    ]);
    const page = rows.slice(0, 30);
    const nextCursor = rows.length > 30 ? commentCursor(page[page.length - 1]) : null;
    return json({ total, nextCursor, comments: page.reverse().map(r => ({ id: r.id, text: r.text, at: r.createdAt, mine: r.userId === userId, name: r.user.publicStats?.name || r.user.name?.split(/\s+/)[0] || "Студент" })) });
  } catch { return json({ error: "Комментарии временно недоступны" }, 503); }
}

export async function POST(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return json({ error: "Войди в аккаунт" }, 401);
  if (!allowedMutationOrigin(req)) return json({ error: "Запрос отклонён" }, 403);
  if (!rateLimit(`feed-comment:${userId}`, 10, 60_000)) return json({ error: "Слишком часто, подожди минуту" }, 429);
  const body = await boundedJson(req, 3000).catch(() => null) as Record<string, unknown> | null;
  const itemId = body?.itemId, text = typeof body?.text === "string" ? clean(body.text) : "";
  if (typeof itemId !== "string" || !IDS.has(itemId)) return json({ error: "Ролик не найден" }, 400);
  if (!text || text.length > 500) return json({ error: "Комментарий — от 1 до 500 символов" }, 400);
  try {
    const r = await prisma.feedComment.create({ data: { itemId, userId, text }, select: { id: true, text: true, createdAt: true, user: { select: { name: true, publicStats: { select: { name: true } } } } } });
    feedCounts.clear();
    return json({ comment: { id: r.id, text: r.text, at: r.createdAt, mine: true, name: r.user.publicStats?.name || r.user.name?.split(/\s+/)[0] || "Студент" } });
  } catch { return json({ error: "Не получилось отправить" }, 503); }
}

/** Удалить можно только свой комментарий. */
export async function DELETE(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return json({ error: "Войди в аккаунт" }, 401);
  if (!allowedMutationOrigin(req)) return json({ error: "Запрос отклонён" }, 403);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!id || id.length > 40) return json({ error: "Нет такого комментария" }, 400);
  try { await prisma.feedComment.deleteMany({ where: { id, userId } }); feedCounts.clear(); return json({ ok: true }); }
  catch { return json({ error: "Не получилось удалить" }, 503); }
}
