import type { Show, Track } from "./types";
/** Проверенные 2026-12-24 подкасты: звук отдают по https. */
export const PICKED_SHOWS = [1840255296, 1816913965, 1300339345, 1602372286, 1498086274, 1150510297];

type Raw = Record<string, unknown>;
const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
/** Адрес по https; по http браузер на защищённой странице звук и картинки не отдаст. */
export function safeUrl(v: unknown): string {
  try { const u = new URL(str(v, 3000)); if (u.protocol === "http:") u.protocol = "https:"; return u.protocol === "https:" ? u.href : ""; } catch { return ""; }
}
export function toShow(r: Raw): Show | null {
  const id = Number(r.collectionId), title = str(r.collectionName);
  if (!Number.isSafeInteger(id) || id <= 0 || !title || r.kind === "podcast-episode") return null;
  return { id, title, author: str(r.artistName), cover: safeUrl(r.artworkUrl600 ?? r.artworkUrl100).replace("/600x600bb", "/300x300bb"), episodes: Number(r.trackCount) || 0 };
}
export type Episode = Track & { date: string };
export function toEpisode(r: Raw, show: Show): Episode | null {
  const src = safeUrl(r.episodeUrl), title = str(r.trackName), id = Number(r.trackId);
  if (r.kind !== "podcast-episode" || !src || !title || !Number.isSafeInteger(id) || r.episodeContentType === "video") return null;
  return { id: `pod-${id}`, title, artist: show.title, src, cover: show.cover || undefined, duration: Math.round(Number(r.trackTimeMillis) / 1000) || undefined, kind: "episode", from: `p/${show.id}`, date: str(r.releaseDate, 10) };
}
