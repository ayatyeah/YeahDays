/**
 * Формат материалов курса: конспекты и тесты с выбором ответа.
 * Повторяет устройство старых курсов (лекция → части → вопросы, термины,
 * пробный экзамен), но проще: один файл на курс в src/lib/yg/study/courses/.
 *
 * Как добавить курс — см. REDESIGN.md, раздел «Конспекты и тесты».
 */

import type { CourseKey } from "../data";

/** Текст на двух языках. en необязателен: без него переключатель RU/EN скрыт. */
export interface Text { ru: string; en?: string }

/**
 * Конспект части — мини-markdown, по строке на блок:
 *   "## Заголовок"  — подзаголовок;
 *   "- пункт"       — пункт списка (список вида "- **Термин**: текст" рисуется карточкой определений);
 *   "> пример"      — выделенный блок; ">* " — главная мысль, ">! " — осторожно, ошибка на слайде;
 *   "::вид" … "::"  — сложный блок: шаги, таблица, сравнение, код, вопрос, схема (см. blocks.ts);
 *   прочие строки   — абзацы.
 * **жирный** внутри строки — ключевой термин.
 */
export interface Part {
  /** с этой части начинается новый блок лекции (заголовок в оглавлении) */
  block?: Text;
  title: Text;
  notes: Text;
  /** «Коротко»: 1–3 пункта для повторения перед тестом */
  short?: Text;
}

/** Вопрос с одним верным ответом. */
export interface Question {
  q: string;
  options: string[];
  /** индекс верного варианта */
  answer: number;
  /** почему верный ответ верный */
  why: string;
  /** почему неверен каждый вариант (по индексу; у верного — пусто) */
  wrong?: (string | null)[];
}

export interface Lecture {
  title: string;
  parts: Part[];
  /** «Проверить себя» в конце лекции */
  questions: Question[];
}

export interface Term {
  term: string;
  en?: string;
  def: string;
  /** номер лекции, к которой относится термин (0 — первая) */
  lecture: number;
}

export interface MockExam {
  name: string;
  minutes: number;
  questions: Question[];
}

export interface CourseMaterials {
  course: CourseKey;
  /**
   * Лекции по порядку. null — лекция запланирована, материалов ещё нет
   * (в списке она будет «Скоро»); названия таких лекций — в planned.
   */
  lectures: (Lecture | null)[];
  planned?: string[];
  terms: Term[];
  mock?: MockExam;
}
