"use client";
import { create } from "zustand";
import type { Clip, Show, Track } from "@/lib/yg/music/types";

/**
 * Личная медиатека: любимое, недавнее, место в выпусках, подписки и ролики.
 * Живёт на устройстве, отдельной записью на каждый аккаунт (ключ с id — его же
 * чистит clearAccountBrowserData при удалении аккаунта).
 */
export const musicKey = (owner: string) => `yg-music-v1:${owner}`;
export interface MusicData { likes: Track[]; recent: Track[]; at: Record<string, number>; shows: Show[]; clips: Clip[]; rate: number; volume: number }
interface Store extends MusicData {
  owner: string | null;
  activate: (owner: string | null) => void;
  like: (t: Track) => void;
  played: (t: Track) => void;
  /** Запомнить место; null — дослушано. */
  mark: (id: string, sec: number | null) => void;
  follow: (s: Show) => void;
  clip: (c: Clip, on: boolean) => void;
  forget: (id: string) => void;
  set: (p: Partial<Pick<MusicData, "rate" | "volume">>) => void;
}
const EMPTY: MusicData = { likes: [], recent: [], at: {}, shows: [], clips: [], rate: 1, volume: 1 };
const arr = <T extends { id: unknown }>(v: unknown, max: number): T[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && "id" in x).slice(0, max) : []);
/** Треки YEAH убраны из приложения: в сохранённом любимом и недавнем их быть не должно. */
const here = (l: Track[]) => l.filter((t) => !String(t.id).startsWith("yeah-"));
export function parseMusic(raw: string | null): MusicData {
  try {
    const d = JSON.parse(raw ?? "null") as Partial<MusicData> | null;
    if (!d || typeof d !== "object") return EMPTY;
    const at = Object.fromEntries(Object.entries(d.at ?? {}).filter(([, v]) => typeof v === "number" && v > 0).slice(-300));
    return { likes: here(arr(d.likes, 1000)), recent: here(arr(d.recent, 30)), at, shows: arr(d.shows, 100), clips: arr(d.clips, 200), rate: [1, 1.25, 1.5, 1.75, 2].includes(d.rate as number) ? d.rate! : 1, volume: typeof d.volume === "number" ? Math.min(1, Math.max(0, d.volume)) : 1 };
  } catch { return EMPTY; }
}
/** Адрес blob: умирает вместе со страницей — в записи его быть не должно. */
const clean = (t: Track): Track => (t.kind === "file" ? { ...t, src: "" } : t);

export const useMusicLibrary = create<Store>()((set, get) => {
  const save = (p: Partial<MusicData>) => {
    set(p);
    const { owner, likes, recent, at, shows, clips, rate, volume } = get();
    if (owner) try { localStorage.setItem(musicKey(owner), JSON.stringify({ likes, recent, at, shows, clips, rate, volume })); } catch { /* хранилище заполнено или закрыто */ }
  };
  return {
    ...EMPTY, owner: null,
    activate: (owner) => {
      if (owner === get().owner) return;
      let raw: string | null = null;
      try { raw = owner ? localStorage.getItem(musicKey(owner)) : null; } catch { /* хранилище закрыто */ }
      set({ ...parseMusic(raw), owner });
    },
    like: (t) => save({ likes: get().likes.some((x) => x.id === t.id) ? get().likes.filter((x) => x.id !== t.id) : [clean(t), ...get().likes] }),
    played: (t) => save({ recent: [clean(t), ...get().recent.filter((x) => x.id !== t.id)].slice(0, 30) }),
    mark: (id, sec) => { const at = { ...get().at }; delete at[id]; if (sec !== null) at[id] = Math.round(sec); save({ at }); },
    follow: (s) => save({ shows: get().shows.some((x) => x.id === s.id) ? get().shows.filter((x) => x.id !== s.id) : [s, ...get().shows] }),
    clip: (c, on) => save({ clips: on ? [c, ...get().clips.filter((x) => x.id !== c.id)] : get().clips.filter((x) => x.id !== c.id) }),
    forget: (id) => { const at = { ...get().at }; delete at[id]; save({ likes: get().likes.filter((x) => x.id !== id), recent: get().recent.filter((x) => x.id !== id), at }); },
    set: (p) => save(p),
  };
});
