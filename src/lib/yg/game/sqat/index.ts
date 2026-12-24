/** SQAT Quest: все главы, поиск по id и сборка вопроса с перемешанными вариантами. */
import c1 from "./ch01"; import c2 from "./ch02"; import c3 from "./ch03"; import c4 from "./ch04";
import c5 from "./ch05"; import c6 from "./ch06"; import c7 from "./ch07"; import c8 from "./ch08";
import c9 from "./ch09"; import c10 from "./ch10"; import c11 from "./ch11"; import c12 from "./ch12";
import type { AskedQuestion, Card, Chapter, QuestionDef, Rnd } from "./types";

export const CHAPTERS: Chapter[] = [c1, c2, c3, c4, c5, c6, c7, c8, c9, c10, c11, c12];
export const ALL_QUESTIONS: QuestionDef[] = CHAPTERS.flatMap((c) => c.questions);
export const ALL_CARDS: Card[] = CHAPTERS.slice(0, 11).flatMap((c) => c.cards);
const Q = new Map(ALL_QUESTIONS.map((x) => [x.id, x]));
const C = new Map(CHAPTERS.flatMap((c) => c.cards).map((x) => [x.id, x]));
export const questionById = (id: string) => Q.get(id);
export const cardById = (id: string) => C.get(id);
export const chapterOfQuestion = (id: string) => Number(id.slice(1).split(".")[0]);

export function shuffle<T>(a: readonly T[], r: Rnd = Math.random): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** Вопрос к показу. Ответ числом: options пуст, answer — само число. */
export function ask(def: QuestionDef, r: Rnd = Math.random): AskedQuestion {
  const m = def.make(r);
  if (m.num !== undefined) return { id: def.id, card: def.card, q: m.q, options: [], answer: m.num, why: m.why, unit: m.unit };
  const options = shuffle(m.options!, r);
  return { id: def.id, card: def.card, q: m.q, options, answer: options.indexOf(m.options![0]), why: m.why };
}

export * from "./types";
export * from "./terms";
