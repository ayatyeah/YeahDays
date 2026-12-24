import { auth } from "@/auth";
import { appleShows } from "@/lib/yg/music/apple";
import { PICKED_SHOWS } from "@/lib/yg/music/shows";
import { rateLimit } from "@/lib/rateLimit";

const json = (v: unknown, status = 200) => Response.json(v, { status, headers: { "Cache-Control": "private, max-age=300" } });
/** Подкасты из открытого каталога Apple: ?q= — поиск, без него — наша подборка. Запрос идёт с сервера, без данных человека. */
export async function GET(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Войди в аккаунт" }, { status: 401 });
  if (!rateLimit(`music:${userId}`, 40, 60_000)) return Response.json({ error: "Слишком часто, подожди минуту" }, { status: 429 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  try { return json({ shows: await appleShows(q || PICKED_SHOWS) }); }
  catch { return Response.json({ error: "Каталог подкастов не отвечает" }, { status: 502 }); }
}
