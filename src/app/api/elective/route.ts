import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { allowedMutationOrigin, boundedJson } from "@/lib/requestSecurity";
import { ELECTIVE_KEYS } from "@/lib/yg/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const valid = (v: unknown): v is string => typeof v === "string" && (ELECTIVE_KEYS as string[]).includes(v);

/** Электив, выбранный этим аккаунтом (null — ещё не выбирал). */
export async function GET() {
  const userId = (await auth())?.user?.id;
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401, headers });
  try {
    const row = await prisma.user.findUnique({ where: { id: userId }, select: { ygElective: true } });
    return Response.json({ elective: valid(row?.ygElective) ? row.ygElective : null }, { headers });
  } catch { return Response.json({ error: "unavailable" }, { status: 503, headers }); }
}

export async function PUT(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId || !allowedMutationOrigin(req)) return new Response(null, { status: 403 });
  const body = await boundedJson(req, 256).catch(() => null) as { elective?: unknown; owner?: unknown } | null;
  if (body?.owner != null && body.owner !== userId) return new Response(null, { status: 409 });
  if (!body || !valid(body.elective)) return new Response(null, { status: 400 });
  try { await prisma.user.update({ where: { id: userId }, data: { ygElective: body.elective } }); }
  catch { return new Response(null, { status: 503 }); }
  return new Response(null, { status: 204 });
}
