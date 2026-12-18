/**
 * /api/account — данные пользователя под его контролем.
 *
 * GET    — выгрузить всё, что о человеке хранится (JSON)
 * DELETE — удалить аккаунт и все данные без следа
 *
 * Это не «фича на будущее»: без экспорта и удаления приложение нельзя
 * подавать в сторы и нельзя честно обещать людям контроль над данными.
 * Оба действия работают только для вошедшего — по анонимному device-id
 * удалять чужое по подсказке клиента нельзя.
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const [user, events, state, personalization, learning, lms, providers, research, studyWorkspace, finalStudy] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          username: true,
          birthYear: true,
          email: true,
          image: true,
          createdAt: true,
          ygElective: true,
          ygReminders: true,
        },
      }),
      prisma.event.findMany({
        where: { userId },
        orderBy: { at: "asc" },
        select: { actionId: true, type: true, category: true, xp: true, at: true },
      }),
      prisma.userState.findUnique({
        where: { userId },
        select: { data: true, clientAt: true, updatedAt: true },
      }),
      prisma.personalizationProfile.findUnique({ where: { userId }, select: { data: true, updatedAt: true } }),
      prisma.learningProfile.findUnique({ where: { userId }, select: { data: true, updatedAt: true } }),
      prisma.lmsConnection.findUnique({ where: { userId }, select: { lastSyncedAt: true, lastError: true, timezone: true } }),
      prisma.account.findMany({ where: { userId }, select: { provider: true, providerAccountId: true } }),
      prisma.researchParticipant.findUnique({ where: { userId } }),
      prisma.studyWorkspace.findUnique({ where: { userId } }),
      prisma.finalStudyWorkspace.findUnique({ where: { userId } }),
    ]);

    const [communityProfile, memberships, posts, attendance, reports, chat, chatHistory, challenge30, eventProgress, eventReports, socialPosts, socialLikes, following, followers] = await Promise.all([
      prisma.communityProfile.findUnique({ where: { userId } }),
      prisma.studyMember.findMany({ where: { userId }, select: { teamId: true, joinedAt: true, team: { select: { name: true, subject: true } } } }),
      prisma.studyPost.findMany({ where: { userId }, select: { id: true, teamId: true, parentId: true, roomId: true, text: true, kind: true, ai: true, createdAt: true } }),
      prisma.studyAttendance.findMany({ where: { userId } }),
      prisma.communityReport.findMany({ where: { userId } }),
      prisma.aiChat.findUnique({ where: { userId }, select: { messages: true, updatedAt: true } }),
      prisma.aiChatArchive.findMany({ where: { userId }, select: { id: true, title: true, messages: true, savedAt: true } }),
      prisma.challenge30.findUnique({ where: { userId }, select: { data: true, updatedAt: true } }),
      prisma.eventProgress.findMany({ where: { userId }, select: { eventId: true, data: true, percent: true, share: true, updatedAt: true } }),
      prisma.eventReport.findMany({ where: { userId }, select: { eventId: true, questionId: true, text: true, createdAt: true } }),
      // Фото — ссылками: сами снимки человек может скачать по ним, пока вошёл в аккаунт.
      prisma.socialPost.findMany({ where: { userId }, select: { id: true, parentId: true, text: true, createdAt: true, media: { orderBy: { position: "asc" }, select: { id: true, width: true, height: true, bytes: true } } } }),
      prisma.socialLike.findMany({ where: { userId }, select: { postId: true, createdAt: true } }),
      prisma.follow.findMany({ where: { followerId: userId }, select: { followingId: true, createdAt: true } }),
      prisma.follow.findMany({ where: { followingId: userId }, select: { followerId: true, createdAt: true } }),
    ]);
    const [studyProgress, feedReactions, feedComments, feedSent, feedReceived] = await Promise.all([
      prisma.studyProgress.findUnique({ where: { userId }, select: { data: true, updatedAt: true } }),
      prisma.feedReaction.findMany({ where: { userId }, select: { itemId: true, kind: true, createdAt: true } }),
      prisma.feedComment.findMany({ where: { userId }, select: { itemId: true, text: true, createdAt: true } }),
      prisma.feedSend.findMany({ where: { fromId: userId }, select: { itemId: true, toId: true, note: true, createdAt: true } }),
      prisma.feedSend.findMany({ where: { toId: userId }, select: { itemId: true, fromId: true, note: true, createdAt: true, seenAt: true } }),
    ]);
    const payload = {
      exportedAt: new Date().toISOString(),
      account: user,
      progress: state?.data ?? null,
      progressUpdatedAt: state?.clientAt ?? null,
      personalization, learning, lms, providers, research, studyWorkspace, finalStudy,
      community: { profile: communityProfile, memberships, posts, attendance, reports },
      chat, chatHistory, challenge30, eventProgress, eventReports,
      social: { posts: socialPosts.map((p) => ({ ...p, media: p.media.map((m) => ({ url: `/api/media/${m.id}`, width: m.width, height: m.height, bytes: m.bytes })) })), likes: socialLikes, following, followers },
      studyProgress,
      feed: { reactions: feedReactions, comments: feedComments, sent: feedSent, received: feedReceived },
      events,
      eventCount: events.length,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="yeahgrind-export.json"`,
      },
    });
  } catch (e) {
    console.error("account export failed:", e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}

export async function DELETE() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    // всё связанное уходит каскадом: события, снимок, сессии, подписки
    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("account delete failed:", e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
