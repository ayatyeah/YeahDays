import { AsyncTtlCache } from "@/lib/asyncTtlCache";
import { toEpisode, toShow, type Episode } from "./shows";
import type { Show } from "./types";

/**
 * Каталог Apple Podcasts (iTunes Search API): открытый, без ключа, около 20
 * запросов в минуту с одного адреса — поэтому ответы держим в памяти. Адрес
 * запроса собираем сами, чужие ссылки сервер не открывает.
 */
type Raw = Record<string, unknown>;
const shows = new AsyncTtlCache<Show[]>(60 * 60_000, 200);
const episodes = new AsyncTtlCache<{ show: Show; episodes: Episode[] } | null>(20 * 60_000, 60);
async function ask(path: string, params: Record<string, string>): Promise<Raw[]> {
  const r = await fetch(`https://itunes.apple.com/${path}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!r.ok) throw new Error(`apple ${r.status}`);
  const d = (await r.json()) as { results?: Raw[] };
  return Array.isArray(d.results) ? d.results : [];
}
const notNull = <T,>(v: T | null): v is T => v !== null;
export const appleShows = (what: string | number[]) => shows.get(typeof what === "string" ? `q:${what.toLowerCase()}` : `ids:${what.join()}`, async () =>
  (await ask(typeof what === "string" ? "search" : "lookup", typeof what === "string" ? { term: what, media: "podcast", limit: "24", country: "KZ" } : { id: what.join() })).map(toShow).filter(notNull));
export const appleEpisodes = (id: number) => episodes.get(String(id), async () => {
  const rows = await ask("lookup", { id: String(id), media: "podcast", entity: "podcastEpisode", limit: "120" });
  const show = rows.map(toShow).find(notNull);
  return show ? { show, episodes: rows.map((r) => toEpisode(r, show)).filter(notNull) } : null;
});
