"use client";
import { create } from "zustand";
import type { Track } from "@/lib/yg/music/types";
import { useMusicLibrary } from "@/store/useMusicLibrary";
import { fileUrl } from "./files";

/**
 * Плеер YeahMusic. <audio> один на приложение и живёт вне React: переход
 * между разделами музыку не рвёт. Очередь — то, что играет сейчас; что
 * любимое и где остановились — в useMusicLibrary.
 */
export type Repeat = "off" | "all" | "one";
interface PlayerState {
  queue: Track[]; order: number[]; pos: number;
  playing: boolean; loading: boolean; error: string;
  time: number; duration: number;
  shuffle: boolean; repeat: Repeat;
  /** Таймер сна: когда замолчать (мс) или "end" — после этого трека. */
  sleep: number | "end" | null;
  open: boolean;
}
export const usePlayer = create<PlayerState>()(() => ({ queue: [], order: [], pos: 0, playing: false, loading: false, error: "", time: 0, duration: 0, shuffle: false, repeat: "off", sleep: null, open: false }));
const { getState: get, setState: set } = usePlayer;
const lib = useMusicLibrary.getState;
export const currentOf = (s: PlayerState): Track | null => s.queue[s.order[s.pos]] ?? null;
export const useCurrent = () => usePlayer(currentOf);

/** Порядок очереди; при перемешивании выбранный трек идёт первым. */
export function makeOrder(n: number, first: number, shuffle: boolean, rnd = Math.random): number[] {
  const o = Array.from({ length: n }, (_, i) => i);
  if (!shuffle) return o;
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  const at = o.indexOf(first); if (at > 0) [o[0], o[at]] = [o[at], o[0]];
  return o;
}

let audio: HTMLAudioElement | null = null;
let savedAt = 0, seekTo = 0, sleepTimer: ReturnType<typeof setTimeout> | undefined;
/** Место запоминаем только в выпусках длиннее двух минут: песню слушают сначала. */
const keeps = (t: Track | null, d: number) => t?.kind === "episode" && d > 120;

function remember(force = false) {
  const t = currentOf(get()), a = audio;
  if (!a || !t || !keeps(t, a.duration)) return;
  if (!force && Math.abs(a.currentTime - savedAt) < 5) return;
  savedAt = a.currentTime;
  lib().mark(t.id, a.currentTime < 5 || a.currentTime > a.duration - 10 ? null : a.currentTime);
}
function session() {
  const m = typeof navigator !== "undefined" ? navigator.mediaSession : undefined, t = currentOf(get());
  if (!m || !t) return;
  m.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: "YeahMusic", artwork: [{ src: t.cover ?? "/icon-512-yg2.png", sizes: t.cover ? "600x600" : "512x512" }] });
  const on = (k: MediaSessionAction, f: MediaSessionActionHandler | null) => { try { m.setActionHandler(k, f); } catch { /* браузер не знает действия */ } };
  on("play", () => void resume()); on("pause", pause); on("stop", pause);
  on("previoustrack", prev); on("nexttrack", () => next());
  // На экране блокировки iPhone кнопки ±15 с вытесняют «следующий», поэтому они только у выпусков.
  const talk = t.kind === "episode";
  on("seekbackward", talk ? () => skip(-15) : null); on("seekforward", talk ? () => skip(15) : null);
  on("seekto", (d) => { if (d.seekTime !== undefined) seek(d.seekTime); });
}
function place() {
  const a = audio, m = navigator.mediaSession;
  if (a && Number.isFinite(a.duration) && a.duration > 0) try { m?.setPositionState?.({ duration: a.duration, position: Math.min(a.currentTime, a.duration), playbackRate: a.playbackRate }); } catch { /* не поддержано */ }
}
function el(): HTMLAudioElement {
  if (audio) return audio;
  const a = (audio = new Audio());
  a.preload = "auto";
  a.addEventListener("loadedmetadata", () => {
    if (seekTo && seekTo < a.duration - 5) a.currentTime = seekTo;
    seekTo = 0; set({ duration: Number.isFinite(a.duration) ? a.duration : 0 }); place();
  });
  a.addEventListener("timeupdate", () => { set({ time: a.currentTime }); remember(); });
  a.addEventListener("playing", () => { set({ playing: true, loading: false, error: "" }); place(); if (navigator.mediaSession) navigator.mediaSession.playbackState = "playing"; });
  a.addEventListener("waiting", () => set({ loading: true }));
  a.addEventListener("pause", () => { if (a.ended) return; set({ playing: false, loading: false }); remember(true); if (navigator.mediaSession) navigator.mediaSession.playbackState = "paused"; });
  a.addEventListener("seeked", place);
  a.addEventListener("ended", ended);
  a.addEventListener("error", () => { if (a.getAttribute("src")) set({ playing: false, loading: false, error: navigator.onLine ? "Не удалось включить" : "Нет связи" }); });
  // Включили ролик или историю со звуком — музыка уступает.
  document.addEventListener("play", (e) => { const x = e.target; if (x !== a && x instanceof HTMLMediaElement && !x.muted && x.volume > 0) pause(); }, true);
  window.addEventListener("pagehide", () => remember(true));
  return a;
}
function start() {
  const a = el(), t = currentOf(get());
  if (!t) return;
  const src = t.kind === "file" ? fileUrl(t.id) || t.src : t.src;
  savedAt = 0; seekTo = t.kind === "episode" ? lib().at[t.id] ?? 0 : 0;
  set({ time: seekTo, duration: t.duration ?? 0, loading: true, error: "" });
  if (!src) { a.pause(); set({ playing: false, loading: false, error: "Файла нет на этом устройстве" }); return; }
  a.src = src;
  a.playbackRate = a.defaultPlaybackRate = t.kind === "episode" ? lib().rate : 1;
  a.volume = lib().volume;
  session(); lib().played(t);
  void resume();
}
function ended() {
  const s = get(), t = currentOf(s);
  if (t) lib().mark(t.id, null);
  if (s.sleep === "end") { set({ sleep: null, playing: false }); return; }
  if (s.repeat === "one") { seek(0); void resume(); return; }
  if (s.pos + 1 < s.order.length) { set({ pos: s.pos + 1 }); start(); }
  else if (s.repeat === "all") { set({ pos: 0 }); start(); }
  else set({ playing: false, loading: false });
}

export async function resume() {
  try { await el().play(); }
  catch (e) { if ((e as DOMException).name === "NotAllowedError") set({ playing: false, loading: false }); }
}
export function pause() { audio?.pause(); }
export function playQueue(queue: Track[], index: number) {
  const s = get();
  if (currentOf(s)?.id === queue[index]?.id && !s.error) { toggle(); return; }
  remember(true);
  const order = makeOrder(queue.length, index, s.shuffle);
  set({ queue, order, pos: s.shuffle ? 0 : index });
  start();
}
export function toggle() {
  const s = get();
  if (!currentOf(s)) return;
  if (s.error || !audio?.getAttribute("src")) { start(); return; }
  if (audio.paused) void resume(); else pause();
}
export function next() {
  const s = get(); if (!s.order.length) return;
  remember(true);
  if (s.pos + 1 >= s.order.length && s.repeat === "off") { pause(); seek(0); return; }
  set({ pos: (s.pos + 1) % s.order.length }); start();
}
export function prev() {
  const s = get(); if (!s.order.length) return;
  if (s.time > 4 || (s.pos === 0 && s.repeat === "off")) { seek(0); return; }
  remember(true);
  set({ pos: (s.pos - 1 + s.order.length) % s.order.length }); start();
}
export function jump(pos: number) { if (pos === get().pos) { toggle(); return; } remember(true); set({ pos }); start(); }
export function seek(t: number) {
  if (!audio) return;
  const to = Math.max(0, Math.min(t, audio.duration || t));
  audio.currentTime = to; set({ time: to });
}
export const skip = (d: number) => seek((audio?.currentTime ?? 0) + d);
export function setRate(rate: number) { lib().set({ rate }); if (audio && currentOf(get())?.kind === "episode") { audio.playbackRate = audio.defaultPlaybackRate = rate; place(); } }
export function setVolume(volume: number) { lib().set({ volume }); if (audio) audio.volume = volume; }
export function toggleShuffle() {
  const s = get(), now = s.order[s.pos] ?? 0, shuffle = !s.shuffle;
  set({ shuffle, order: makeOrder(s.queue.length, now, shuffle), pos: shuffle ? 0 : now });
}
export const cycleRepeat = () => set((s) => ({ repeat: s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off" }));
export function setSleep(v: number | "end" | null) {
  clearTimeout(sleepTimer);
  if (typeof v === "number") { set({ sleep: Date.now() + v * 60_000 }); sleepTimer = setTimeout(() => { pause(); set({ sleep: null }); }, v * 60_000); }
  else set({ sleep: v });
}
/** Удалили трек с устройства: убрать из очереди, а если он играл — замолчать. */
export function dropTrack(id: string) {
  const s = get(), i = s.queue.findIndex((t) => t.id === id);
  if (i < 0) return;
  if (currentOf(s)?.id === id) { stopMusic(); return; }
  const now = currentOf(s), queue = s.queue.filter((t) => t.id !== id), order = s.order.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x));
  set({ queue, order, pos: Math.max(0, order.findIndex((x) => queue[x].id === now?.id)) });
}
export function stopMusic() {
  remember(true); clearTimeout(sleepTimer);
  if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
  set({ queue: [], order: [], pos: 0, playing: false, loading: false, error: "", time: 0, duration: 0, sleep: null, open: false });
  if (typeof navigator !== "undefined" && navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = "none"; }
}
