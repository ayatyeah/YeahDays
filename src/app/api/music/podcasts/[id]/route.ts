import { auth } from "@/auth";
import { appleEpisodes } from "@/lib/yg/music/apple";
import { rateLimit } from "@/lib/rateLimit";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "Войди в аккаунт" }, { status: 401 });
  if (!rateLimit(`music:${userId}`, 40, 60_000)) return Response.json({ error: "Слишком часто, подожди минуту" }, { status: 429 });
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) return Response.json({ error: "Подкаст не найден" }, { status: 404 });
  try {
    const found = await appleEpisodes(Number(id));
    return found ? Response.json(found, { headers: { "Cache-Control": "private, max-age=300" } }) : Response.json({ error: "Подкаст не найден" }, { status: 404 });
  } catch { return Response.json({ error: "Каталог подкастов не отвечает" }, { status: 502 }); }
}
