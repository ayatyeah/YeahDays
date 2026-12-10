import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rateLimit";
import { allowedMutationOrigin, boundedJson } from "@/lib/requestSecurity";
import { blockedIds } from "@/lib/communityDb";
import { feedCounts } from "@/lib/feedCounts";
import { FEED } from "@/lib/feed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IDS = new Set(FEED.map((f) => f.id));
const headers = { "Cache-Control": "private, no-store" };
const json = (v: unknown, status = 200) => Response.json(v, { status, headers });
const nameOf = (u: { name: string | null; publicStats?: { name: string } | null }) => u.publicStats?.name || u.name?.split(/\s+/)[0] || "Студент";

/**
 * Состояние ленты для меня: счётчики лайков и комментариев, мои лайки и
 * сохранения, входящие от друзей и список друзей для «Отправить».
 */
export async function GET() {
  const userId = (await auth())?.user?.id;
  if (!userId) return json({ error: "Войди в аккаунт" }, 401);
  try {
    const blocked = await blockedIds(userId);
    const [likes, comments, mine, inbox, links] = await Promise.all([
      feedCounts.get("likes", async () => { const rows = await prisma.feedReaction.groupBy({ by: ["itemId"], where: { kind: "like", itemId: { in: [...IDS] } }, _count: true }); return rows; }),
      feedCounts.get("comments:" + [...blocked].sort().join(","), async () => { const rows = await prisma.feedComment.groupBy({ by: ["itemId"], where: { itemId: { in: [...IDS] }, userId: { notIn: blocked } }, _count: true }); return rows; }),
      prisma.feedReaction.findMany({ where: { userId, itemId: { in: [...IDS] } }, select: { itemId: true, kind: true } }),
      prisma.feedSend.findMany({ where: { toId: userId, fromId: { notIn: blocked } }, orderBy: { createdAt: "desc" }, take: 50,
        select: { id: true, itemId: true, note: true, createdAt: true, seenAt: true, from: { select: { name: true, publicStats: { select: { name: true } } } } } }),
      prisma.friendship.findMany({ where: { userId, friendId: { notIn: blocked } }, select: { friend: { select: { id: true, name: true, publicStats: { select: { name: true } } } } } }),
    ]);
    const items: Record<string, { likes: number; comments: number; liked: boolean; saved: boolean }> = {};
    for (const id of IDS) items[id] = { likes: 0, comments: 0, liked: false, saved: false };
    for (const l of likes) if (items[l.itemId]) items[l.itemId].likes = l._count;
    for (const c of comments) if (items[c.itemId]) items[c.itemId].comments = c._count;
    for (const m of mine) if (items[m.itemId]) { if (m.kind === "like") items[m.itemId].liked = true; else if (m.kind === "save") items[m.itemId].saved = true; }
    return json({
      items,
      inbox: inbox.filter((x) => IDS.has(x.itemId)).map((x) => ({ id: x.id, itemId: x.itemId, note: x.note, at: x.createdAt, seen: !!x.seenAt, from: nameOf(x.from) })),
      friends: links.map((l) => ({ id: l.friend.id, name: nameOf(l.friend) })).sort((a, b) => a.name.localeCompare(b.name, "ru")),
    });
  } catch { return json({ error: "Лента временно недоступна" }, 503); }
}

/**
 * Действия: like/unlike, save/unsave, send (другу), seen (входящие прочитаны).
 */
export async function POST(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return json({ error: "Войди в аккаунт" }, 401);
  if (!allowedMutationOrigin(req)) return json({ error: "Запрос отклонён" }, 403);
  if (!rateLimit(`feed:${userId}`, 60, 60_000)) return json({ error: "Слишком часто, подожди минуту" }, 429);
  const body = await boundedJson(req, 2000).catch(() => null) as Record<string, unknown> | null;
  const action = body?.action, itemId = body?.itemId;
  try {
    if (action === "seen") {
      await prisma.feedSend.updateMany({ where: { toId: userId, seenAt: null }, data: { seenAt: new Date() } });
      return json({ ok: true });
    }
    if (typeof itemId !== "string" || !IDS.has(itemId)) return json({ error: "Ролик не найден" }, 400);
    if (action === "like" || action === "save") {
      await prisma.feedReaction.upsert({ where: { userId_itemId_kind: { userId, itemId, kind: action } }, create: { userId, itemId, kind: action }, update: {} });
      feedCounts.clear();
      return json({ ok: true });
    }
    if (action === "unlike" || action === "unsave") {
      await prisma.feedReaction.deleteMany({ where: { userId, itemId, kind: action.slice(2) } });
      feedCounts.clear();
      return json({ ok: true });
    }
    if (action === "send") {
      const to = Array.isArray(body?.to) ? [...new Set(body!.to.filter((x): x is string => typeof x === "string"))] : [];
      const note = typeof body?.note === "string" ? body.note.trim().slice(0, 200) : "";
      if (!to.length || to.length > 20) return json({ error: "Выбери, кому отправить" }, 400);
      if (!rateLimit(`feed-send:${userId}`, 30, 60 * 60_000)) return json({ error: "Слишком много отправок, попробуй позже" }, 429);
      // Только своим друзьям и не тем, кто в блоке.
      const blocked = await blockedIds(userId);
      const ok = await prisma.friendship.findMany({ where: { userId, friendId: { in: to.filter((id) => !blocked.includes(id)) } }, select: { friendId: true } });
      if (!ok.length) return json({ error: "Отправлять можно только друзьям" }, 403);
      await prisma.feedSend.createMany({ data: ok.map((f) => ({ itemId, fromId: userId, toId: f.friendId, note: note || null })) });
      return json({ ok: true, sent: ok.length });
    }
    return json({ error: "Неизвестное действие" }, 400);
  } catch { return json({ error: "Не получилось, попробуй ещё раз" }, 503); }
}
