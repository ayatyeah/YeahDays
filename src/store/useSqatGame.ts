"use client";
/** Сохранение SQAT Quest. Живёт на устройстве (localStorage), сервер не трогает. */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ALL_QUESTIONS, CHAPTERS, grade, learnedTerms, TERMS, type TermStats } from "@/lib/yg/game/sqat";

/** r — верно всего, w — ошибок всего, s — верных подряд. */
export interface QStat { r: number; w: number; s: number }
export interface SaveData {
  started: boolean; done: number[]; grades: Record<string, { grade: string; acc: number; time: number }>;
  q: Record<string, QStat>;
  /** лесенка терминов */
  t: TermStats;
  /** лучший результат экзамена, % */
  exam: number; puzzles: Record<string, boolean>; cards: string[];
  coins: number; coffee: number; hearts: number; blade: number; hoodies: string[]; hoodie: string;
  run: { chapter: number; cleared: number[] } | null; time: number; kills: number;
  set: { music: number; sfx: number; calm: boolean; difficulty: 0 | 1 | 2 };
}
interface Store extends SaveData {
  answer: (id: string, ok: boolean) => void;
  /** cap 3 — проверка с вариантами: на последнюю ступень поднимает только ответ по памяти */
  term: (id: string, ok: boolean, cap?: number) => void;
  patch: (p: Partial<SaveData>) => void;
  finish: (n: number, g: { grade: string; acc: number; time: number }, kills: number) => void;
  reset: () => void;
}
const EMPTY: SaveData = { started: false, done: [], grades: {}, q: {}, t: {}, exam: 0, puzzles: {}, cards: [], coins: 0, coffee: 1, hearts: 0, blade: 0, hoodies: ["gray"], hoodie: "gray", run: null, time: 0, kills: 0, set: { music: 0.5, sfx: 0.7, calm: false, difficulty: 1 } };

/** Вопрос освоен: верно с первого раза либо дважды подряд после ошибки. */
export const mastered = (s?: QStat) => !!s && s.s >= (s.w ? 2 : 1);
export const TOTAL_Q = ALL_QUESTIONS.length;
export const masteredCount = (q: SaveData["q"]) => ALL_QUESTIONS.filter((x) => mastered(q[x.id])).length;
/** Сначала ошибки, потом новые, потом освоенные; внутри группы — вперемешку. */
export function rankIds(ids: string[], q: SaveData["q"]): string[] {
  const k = (id: string) => { const s = q[id]; return (!s ? 1 : mastered(s) ? 3 : s.s === 0 ? 0 : 0.5) + Math.random() * 0.4; };
  return ids.map((id) => [id, k(id)] as const).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
}
export const finalOpen = (s: Pick<SaveData, "done" | "q" | "t">) => CHAPTERS.slice(0, 11).every((c) => s.done.includes(c.n)) && masteredCount(s.q) >= TOTAL_Q * 0.8 && learnedTerms(s.t, 3) >= TERMS.length * 0.8;

export function perksOf(s: SaveData) {
  const e = new Set<string>(), n = (k: string) => s.done.filter((d) => CHAPTERS[d - 1]?.artifact.effect === k).length;
  s.done.forEach((d) => CHAPTERS[d - 1] && e.add(CHAPTERS[d - 1].artifact.effect));
  return { maxHp: 5 + n("heart") + s.hearts, dmg: 1 + n("power") * 0.5 + s.blade * 0.5, ranged: e.has("ranged"), triple: e.has("triple"), dash: e.has("dash"), magnet: e.has("magnet"), regen: e.has("regen"), hint: e.has("hint"), maxCoffee: 3 + (e.has("coffee") ? 2 : 0), freeCoffee: e.has("coffee") };
}

export const useSqatGame = create<Store>()(persist((set) => ({
  ...EMPTY,
  answer: (id, ok) => set((s) => { const o = s.q[id] ?? { r: 0, w: 0, s: 0 }; return { q: { ...s.q, [id]: ok ? { r: o.r + 1, w: o.w, s: o.s + 1 } : { r: o.r, w: o.w + 1, s: 0 } } }; }),
  term: (id, ok, cap) => set((s) => ({ t: { ...s.t, [id]: grade(s.t[id], ok, Date.now(), cap) } })),
  patch: (p) => set(p),
  finish: (n, g, kills) => set((s) => { const old = s.grades[n]; return { done: s.done.includes(n) ? s.done : [...s.done, n], grades: { ...s.grades, [n]: old && old.acc > g.acc ? old : g }, run: null, time: s.time + g.time, kills: s.kills + kills }; }),
  reset: () => set((s) => ({ ...EMPTY, set: s.set })),
}), {
  name: "yg-sqat-game", version: 1,
  merge: (raw, cur) => { const r = (raw ?? {}) as Partial<SaveData>; return { ...cur, ...r, set: { ...cur.set, ...r.set } }; },
}));
