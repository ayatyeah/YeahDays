import { pmVideos } from "@/lib/events/projectManagement/videos";
import { cnVideos } from "@/lib/events/computerNetworks/videos";
import type { ExplainerVideo } from "@/lib/events/types";
import { STORIES, storyTimings } from "@/lib/stories";
import podcast from "./podcast.json";
import type { Collection, CollectionCard, Track } from "./types";

/**
 * Каталог YeahMusic. Собирается на сервере: сценарии разборов и историй
 * весят сотни килобайт, странице нужны только названия и адреса звука.
 * Все песни — свои: треки YEAH и музыка из scripts/study-music.py. Чужие
 * mp3 сюда класть нельзя — известные артисты играют через YouTube (clips.ts).
 */
const A = "/yeahmusic", cover = (id: string) => `${A}/covers/${id}.webp`;
const yeah: [string, string, number][] = [["my-s-toboy", "Мы с тобой", 126], ["o-tebe", "О тебе", 110], ["next-up", "Next Up", 106], ["demki", "Пара демок", 100], ["polomka", "Поломка", 91], ["ne-para", "Не пара", 91], ["shum", "Шум", 72], ["rifma", "Где рифма?", 38]];
const study: [string, string, number][] = [["night-library", "Ночная библиотека", 123], ["first-snow", "Первый снег", 116], ["bus-window", "Окно автобуса", 137], ["deadline-tomorrow", "Дедлайн завтра", 136], ["rain-over-esil", "Дождь над Есилем", 123], ["coffee-at-seven", "Кофе в семь", 131], ["steppe", "Степь", 112], ["last-page", "Последняя страница", 117]];

const explainers = (list: ExplainerVideo[], from: string, art: string, artist: string): Track[] => list.filter((v) => v.audio).map((v) => {
  const m = /-l(\d+)-p(\d+)/.exec(v.partId);
  return { id: v.id, title: v.title.ru, artist: m ? `${artist} · Лекция ${m[1]}, часть ${m[2]}` : artist, src: v.audio!.src, duration: Math.round(v.audio!.duration), cover: cover(art), kind: "episode", from };
});

export const COLLECTIONS: Collection[] = [
  { id: "yeah", title: "YEAH", subtitle: "Песни", cover: cover("yeah"), kind: "music", tracks: yeah.map(([id, title, duration]) => ({ id: `yeah-${id}`, title, artist: "YEAH", src: `${A}/yeah/${id}.m4a`, cover: cover(id), duration, kind: "song", from: "yeah" })) },
  { id: "study", title: "Для учёбы", subtitle: "Музыка без слов", cover: cover("night-library"), kind: "music", tracks: study.map(([id, title, duration]) => ({ id: `study-${id}`, title, artist: "YeahMusic", src: `${A}/study/${id}.m4a`, cover: cover(id), duration, kind: "study", from: "study" })) },
  { id: "sqat", title: "SQAT вслух", subtitle: "Лекции 1 и 2 в диалогах", cover: cover("pod-sqat"), kind: "podcast", tracks: (podcast as { id: string; title: string; lecture: number; duration: number }[]).map((e, i) => ({ id: e.id, title: `${i + 1}. ${e.title}`, artist: `SQAT вслух · Лекция ${e.lecture}`, src: `${A}/podcast/${e.id}.m4a`, cover: cover("pod-sqat"), duration: e.duration, kind: "episode", from: "sqat" })) },
  { id: "pm", title: "Project Management", subtitle: "Разборы за минуту", cover: cover("pod-pm"), kind: "podcast", tracks: explainers(pmVideos, "pm", "pod-pm", "Project Management") },
  { id: "networks", title: "Computer Networks", subtitle: "Разборы за минуту", cover: cover("pod-cn"), kind: "podcast", tracks: explainers(cnVideos, "networks", "pod-cn", "Computer Networks") },
  ...STORIES.map((s): Collection => {
    const time = storyTimings(s.id), art = `/stories/${s.id}/frames/${s.cover}.webp`;
    return { id: s.id, title: s.title, subtitle: s.lecture.label, cover: art, kind: "story", tracks: s.scenes.filter((x) => time[x.id]).map((x, i) => ({ id: `${s.id}-${x.id}`, title: `${i + 1}. ${x.title}`, artist: s.title, src: `/stories/${s.id}/audio/${x.id}.m4a`, cover: art, duration: Math.round(time[x.id].duration), kind: "episode", from: s.id })) };
  }),
].filter((c) => c.tracks.length > 0) as Collection[];

export const collectionById = (id: string) => COLLECTIONS.find((c) => c.id === id);
export const card = ({ tracks, ...c }: Collection): CollectionCard => ({ ...c, count: tracks.length, duration: tracks.reduce((a, t) => a + (t.duration ?? 0), 0) });
