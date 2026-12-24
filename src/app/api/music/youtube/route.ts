import { auth } from "@/auth";
import { rateLimit } from "@/lib/rateLimit";

/** Название ролика по его коду (oEmbed YouTube). Заодно проверка, что ролик есть и его можно встраивать. */
export async function GET(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Войди в аккаунт" }, { status: 401 });
  if (!rateLimit(`music:${userId}`, 40, 60_000)) return Response.json({ error: "Слишком часто, подожди минуту" }, { status: 429 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[\w-]{11}$/.test(id)) return Response.json({ error: "Это не ссылка на ролик YouTube" }, { status: 400 });
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if ([400, 401, 403, 404].includes(r.status)) return Response.json({ error: "Ролик закрыт или его нельзя встроить" }, { status: 404 });
    if (!r.ok) throw new Error();
    const d = (await r.json()) as { title?: unknown; author_name?: unknown };
    return Response.json({ clip: { id, title: String(d.title ?? "YouTube").slice(0, 200), artist: String(d.author_name ?? "").slice(0, 100) } });
  } catch { return Response.json({ error: "YouTube не отвечает" }, { status: 502 }); }
}
