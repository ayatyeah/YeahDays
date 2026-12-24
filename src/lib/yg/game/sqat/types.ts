/**
 * Игра SQAT Quest: формат содержания.
 *
 * Глава = блок лекции. Внутри: карточки знаний (свитки в подземелье),
 * вопросы (стражи ворот и щиты босса) и головоломки, где материал надо
 * не выбрать, а сделать: нажать в порядке, разнести, пройти путь.
 */

export type Rnd = () => number;

/** Вопрос после сборки: варианты уже перемешаны, генераторы посчитаны. */
export interface AskedQuestion {
  id: string;
  q: string;
  /** варианты; пусто — ответ числом */
  options: string[];
  answer: number;
  why: string;
  unit?: string;
  card: string;
}

export interface QuestionDef {
  id: string;
  /** id карточки, где лежит ответ */
  card: string;
  make: (r: Rnd) => { q: string; /** первый — верный */ options?: string[]; num?: number; unit?: string; why: string };
}

export interface Card {
  id: string;
  title: string;
  /** мини-markdown: "- " пункт, "> " пример, **термин** */
  body: string;
  /** одна строка, которую надо унести с собой */
  key: string;
  /** слайды лекции */
  src: string;
}

export interface Line { who: string; text: string }

export interface PathNode { id: string; x: number; y: number; decision?: boolean }

interface PuzzleBase { id: string; title: string; ask: string; why: string; card: string }
export type Puzzle =
  | (PuzzleBase & { kind: "order"; items: string[] })
  | (PuzzleBase & { kind: "sort"; bins: { name: string; items: string[] }[] })
  | (PuzzleBase & { kind: "set"; right: string[]; wrong: string[] })
  | (PuzzleBase & { kind: "path"; nodes: PathNode[]; edges: [string, string, string?][]; path: string[] });

/** Испытание — последняя фаза босса: собрать по порядку или взять только верное прямо под огнём. Не больше шести рун. */
export type Trial = { kind: "order"; ask: string; items: string[] } | { kind: "set"; ask: string; right: string[]; wrong: string[] };

export type AttackName =
  | "radial" | "aimed" | "spiral" | "rain" | "charge" | "laser" | "quad"
  | "wall" | "summon" | "homing" | "blink" | "ring" | "checker";

export interface BossDef {
  key: string;
  name: string;
  title: string;
  attacks: AttackName[];
  /** сколько щитов (верных ответов) нужно */
  shields: number;
  intro: Line[];
  outro: Line[];
}

export interface Artifact { name: string; desc: string; effect: "heart" | "power" | "ranged" | "hint" | "dash" | "coffee" | "triple" | "magnet" | "regen" | "none" }

export interface Chapter {
  n: number;
  lecture: 1 | 2 | 0;
  title: string;
  topic: string;
  /** слайды */
  src: string;
  color: string;
  theme: string;
  /**
   * План подземелья: комнаты через направления (> < ^ v).
   * S старт, L свитки, P головоломка, Q страж ворот, F бой, B босс.
   */
  plan: string;
  /** боковые комнаты с сундуком: номер комнаты плана и сторона */
  vaults: [number, ">" | "<" | "^" | "v"][];
  foes: string[];
  intro: Line[];
  cards: Card[];
  questions: QuestionDef[];
  puzzles: Puzzle[];
  boss: BossDef;
  trials: Trial[];
  artifact: Artifact;
}

/* ── Короткая запись вопросов ── */

type Raw = Omit<QuestionDef, "id" | "card"> & { card: number };
/** Выбор: первый вариант верный, на экране они перемешаны. */
export const q = (card: number, text: string, options: string[], why: string): Raw => ({ card, make: () => ({ q: text, options, why }) });
/** Ответ числом. */
export const num = (card: number, text: string, n: number, why: string, unit?: string): Raw => ({ card, make: () => ({ q: text, num: n, why, unit }) });
/** Новые числа при каждом показе: формулу не заучить по ответу. */
export const gen = (card: number, make: QuestionDef["make"]): Raw => ({ card, make });
export const int = (r: Rnd, a: number, b: number) => a + Math.floor(r() * (b - a + 1));

type PuzzleIn<T> = T extends { card: string; id: string } ? Omit<T, "card" | "id"> & { card: number } : never;
type ChapterIn = Omit<Chapter, "cards" | "questions" | "puzzles"> & {
  cards: Omit<Card, "id">[]; questions: Raw[]; puzzles: PuzzleIn<Puzzle>[];
};
export function chapter(c: ChapterIn): Chapter {
  const cid = (i: number) => `${c.n}.${i + 1}`;
  return {
    ...c,
    cards: c.cards.map((x, i) => ({ ...x, id: cid(i) })),
    questions: c.questions.map((x, i) => ({ ...x, id: `q${c.n}.${i + 1}`, card: cid(x.card) })),
    puzzles: c.puzzles.map((x, i) => ({ ...x, id: `p${c.n}.${i + 1}`, card: cid(x.card) }) as Puzzle),
  };
}
