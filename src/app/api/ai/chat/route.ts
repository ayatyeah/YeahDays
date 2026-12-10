import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rateLimit";
import { dailyLimit } from "@/lib/aiLimit";
import { geminiAvailable } from "@/lib/geminiTutor";
import { streamGeminiChat, type ChatMessage } from "@/lib/aiChat";
import { requestScopes, permittedHistory, AI_ACCESS_VERSION, type AiScope } from "@/lib/aiAccess";
import { loadAiContext } from "@/lib/aiContext";
import { allowedMutationOrigin } from "@/lib/requestSecurity";
import { ATTACH_REQUEST_BYTES, AttachmentError, readAttachments, type AttachmentMeta, type AttachmentPart } from "@/lib/chatAttachments";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
const available = geminiAvailable;
const view = (row: any) => ({ messages: (row?.messages ?? []) as ChatMessage[], revision: row?.revision ?? 0, busy: !!row?.pendingId && Date.now() - new Date(row.pendingAt).getTime() < 120000, available: available() });
export async function GET(req: Request) {
  const userId = (await auth())?.user?.id; if (!userId) return json({ error: "Войди в аккаунт" }, 401);
  try {
    const meta = await prisma.aiChat.findUnique({ where: { userId }, select: { revision: true, pendingId: true, pendingAt: true } });
    const etag = `W/"chat-${meta?.revision ?? 0}-${view(meta).busy ? 1 : 0}"`;
    const headers = { "Cache-Control": "private, no-store", ETag: etag };
    if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
    const row = await prisma.aiChat.findUnique({ where: { userId } });
    // A write between metadata and body reads must not acknowledge the old revision.
    const currentEtag = `W/"chat-${row?.revision ?? 0}-${view(row).busy ? 1 : 0}"`;
    return NextResponse.json(view(row), { headers: { ...headers, ETag: currentEtag } });
  } catch { return json({ error: "Не удалось загрузить переписку" }, 503); }
}
export async function DELETE() {
  const userId = (await auth())?.user?.id; if (!userId) return json({ error: "Войди в аккаунт" }, 401);
  try {
    const row = await prisma.aiChat.upsert({ where: { userId }, create: { userId, messages: [] }, update: { messages: [], pendingId: null, pendingAt: null, revision: { increment: 1 } } });
    return json(view(row));
  } catch { return json({ error: "Не удалось очистить переписку" }, 503); }
}
export async function POST(req: Request) {
  const userId = (await auth())?.user?.id; if (!userId) return json({ error: "Войди в аккаунт" }, 401);
  // Форму с файлами браузер шлёт кросс-сайтово без preflight — запросы с чужих сайтов отсекаем.
  if (!allowedMutationOrigin(req)) return json({ error: "Запрос отклонён" }, 403);
  if (!rateLimit(`chat:${userId}`, 8, 60000)) return json({ error: "Подожди минуту перед следующим сообщением" }, 429);
  if (!available()) return json({ error: "ИИ пока не подключён на сервере" }, 503);
  let body: any;
  let scopes: AiScope[];
  let files: { meta: AttachmentMeta[]; parts: AttachmentPart[] } | undefined;
  const multipart = (req.headers.get("content-type") || "").toLowerCase().startsWith("multipart/form-data");
  // С вложениями — до ~10 МБ, без них — 26 КБ. Content-Length проверяем заранее, но читаем всё равно со счётчиком.
  const limit = multipart ? ATTACH_REQUEST_BYTES : 26000;
  if (Number(req.headers.get("content-length") || 0) > limit) return json({ error: "Файлы слишком большие: вместе не больше 10 МБ" }, 413);
  try {
    const reader = req.body?.getReader(); if (!reader) throw new Error(); let size = 0; const chunks = [];
    while (true) { const item = await reader.read(); if (item.done) break; size += item.value.length; if (size > limit) { await reader.cancel(); throw new AttachmentError("Файлы слишком большие: вместе не больше 10 МБ"); } chunks.push(item.value); }
    const raw = Buffer.concat(chunks);
    if (multipart) {
      const form = await new Response(raw, { headers: { "content-type": req.headers.get("content-type")! } }).formData();
      const payload = form.get("payload");
      if (typeof payload !== "string" || payload.length > 26000) throw new Error();
      body = JSON.parse(payload);
      const list = form.getAll("file");
      if (list.some((f) => typeof f === "string")) throw new Error();
      if (list.length) files = await readAttachments(list as File[]);
    } else body = JSON.parse(raw.toString("utf8"));
    if (!body || typeof body.message !== "string" || !body.message.trim() || body.message.length > 6000 || typeof body.requestId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.requestId)) throw new Error();
  } catch (e) { return json({ error: e instanceof AttachmentError ? e.message : "Напиши сообщение до 6000 символов" }, e instanceof AttachmentError ? 400 : 400); }
  try { scopes = requestScopes(body); } catch { return json({ error: "Сначала выбери данные и подтверди разрешение на доступ для этого сообщения." }, 400); }
  let reserved = false;
  // Снимок данных читаем параллельно с бронью — это самые долгие запросы к базе перед ответом.
  const contextLoad = loadAiContext(userId, scopes);
  contextLoad.catch(() => {});
  try {
    const reservation = await prisma.$transaction(async tx => {
      await tx.aiChat.upsert({ where: { userId }, create: { userId, messages: [] }, update: {} });
      await tx.$queryRaw`SELECT "userId" FROM "AiChat" WHERE "userId" = ${userId} FOR UPDATE`;
      const row = await tx.aiChat.findUniqueOrThrow({ where: { userId } });
      if ((row.messages as ChatMessage[]).some(m => m.id === body.requestId)) return { row, kind: "done" };
      if ((row.messages as ChatMessage[]).length >= 200) return { row, kind: "full" };
      if (body.expectedRevision !== undefined && body.expectedRevision !== row.revision) return { row, kind: "changed" };
      if (view(row).busy) return { row, kind: "busy" };
      if (!(await dailyLimit(`chat:daily:${userId}`, 60, tx)) || !(await dailyLimit("chat:daily:global", 1000, tx))) return { row, kind: "limit" };
      await tx.aiChat.update({ where: { userId }, data: { pendingId: body.requestId, pendingAt: new Date() } });
      return { row, kind: "reserved" };
    }, { timeout: 15000 });
    if (reservation.kind === "done") return json(view(reservation.row));
    if (reservation.kind === "changed") return json({ error: "Чат изменён на другом устройстве. Дождись обновления истории и отправь сообщение снова." }, 409);
    if (reservation.kind === "full") return json({ error: "В разговоре уже 200 сообщений. Нажми «Новый чат» — этот сохранится в истории." }, 409);
    if (reservation.kind === "busy") return json({ error: "Предыдущий ответ ещё готовится. Подожди немного." }, 409);
    if (reservation.kind === "limit") return json({ error: "Дневной лимит чата исчерпан. Продолжим завтра." }, 429);
    reserved = true;
    const history = reservation.row.messages as ChatMessage[];
    const context = await contextLoad;
    // Если чат очистили, пока шёл ответ, finish() это увидит и не сохранит ответ.
    const upstream = await streamGeminiChat(permittedHistory(history, scopes), body.message.trim(), context, files);
    const release = () => prisma.aiChat.updateMany({ where: { userId, pendingId: body.requestId }, data: { pendingId: null, pendingAt: null } }).catch(() => {});
    /** Сохранить готовый ответ. null — переписку очистили, пока ИИ отвечал. */
    const finish = async (raw: string) => {
      const answer = raw.trim();
      if (!answer || answer.length > 20000) throw new Error("incomplete");
      const at = new Date().toISOString();
      const access = scopes.length ? { scopes, version: AI_ACCESS_VERSION, at } : undefined;
      const messages: ChatMessage[] = [...history, { id: body.requestId, role: "user" as const, text: body.message.trim(), at, access, ...(files?.meta.length ? { attachments: files.meta } : {}) }, { id: `${body.requestId}:reply`, role: "assistant" as const, text: answer, at, access }];
      const updated = await prisma.aiChat.updateMany({ where: { userId, pendingId: body.requestId }, data: { messages: messages as unknown as Prisma.InputJsonValue, pendingId: null, pendingAt: null, revision: { increment: 1 } } });
      return updated.count ? view(await prisma.aiChat.findUnique({ where: { userId } })) : null;
    };
    if (body.stream !== true) {
      const saved = await finish(await new Response(upstream).text());
      return saved ? json(saved) : json({ error: "Переписка была очищена или изменена. Ответ не сохранён." }, 409);
    }
    // Потоковый ответ: строки JSON — {t:"delta",v} по мере печати, в конце {t:"done",chat} или {t:"error",error}.
    // Если вкладку закрыли посреди ответа, он всё равно дочитывается и сохраняется.
    const encoder = new TextEncoder();
    const out = new ReadableStream<Uint8Array>({
      async start(controller) {
        let open = true;
        const send = (item: unknown) => { if (!open) return; try { controller.enqueue(encoder.encode(JSON.stringify(item) + "\n")); } catch { open = false; } };
        let text = "";
        try {
          // Gemini иногда рвёт поток посреди ответа. Повторяем (обычно уже другим ключом);
          // если часть текста уже ушла клиенту — {t:"reset"}, и он печатает ответ заново.
          for (let attempt = 0; ; attempt++) {
            const source = attempt ? await streamGeminiChat(permittedHistory(history, scopes), body.message.trim(), context, files) : upstream;
            const reader = source.getReader(); const decoder = new TextDecoder();
            try {
              for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                const v = decoder.decode(value, { stream: true }); text += v;
                if (text.length > 20000) throw new Error("too long");
                if (v) send({ t: "delta", v });
              }
              text += decoder.decode();
              if (!text.trim()) throw new Error("empty");
              break;
            } catch (e) {
              if (attempt >= 2 || ["too long", "Gemini output truncated"].includes((e as Error).message)) throw e;
              if (text) { text = ""; send({ t: "reset" }); }
            }
          }
          const saved = await finish(text);
          send(saved ? { t: "done", chat: saved } : { t: "error", error: "Переписка была очищена или изменена. Ответ не сохранён." });
        } catch {
          await release();
          send({ t: "error", error: "Gemini не ответил до конца. Сообщение можно отправить повторно." });
        }
        if (open) try { controller.close(); } catch { /* клиент ушёл */ }
      },
    });
    return new Response(out, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "private, no-store", "X-Accel-Buffering": "no" } });
  } catch {
    if (reserved) await prisma.aiChat.updateMany({ where: { userId, pendingId: body.requestId }, data: { pendingId: null, pendingAt: null } }).catch(() => {});
    return json({ error: "Gemini не ответил. Сообщение можно отправить повторно." }, 502);
  }
}
