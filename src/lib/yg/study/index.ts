/**
 * Реестр материалов курсов.
 *
 * Пока настоящих материалов нет, раздел выключен: страница курса
 * показывает заглушку «Здесь пока ничего нет», а адреса
 * /courses/<id>/lecture/…, /quiz/…, /cards, /cheat, /test отвечают 404.
 *
 * Посмотреть дизайн на образце: NEXT_PUBLIC_STUDY_PREVIEW=1 npm run dev,
 * затем /courses/sqat (образец — ./courses/sample-sqat.ts).
 *
 * Чтобы включить настоящие материалы: положить файл курса в ./courses/
 * по образцу sample-sqat.ts, добавить его в MATERIALS и поставить
 * STUDY_ENABLED = true. Подробно — REDESIGN.md, «Конспекты и тесты».
 */

import type { CourseKey } from "../data";
import type { CourseMaterials } from "./types";
import { SAMPLE_SQAT } from "./courses/sample-sqat";

const PREVIEW = process.env.NEXT_PUBLIC_STUDY_PREVIEW === "1";

export const STUDY_ENABLED = PREVIEW;

export const MATERIALS: Partial<Record<CourseKey, CourseMaterials>> = PREVIEW ? { sqat: SAMPLE_SQAT } : {};

/** Материалы курса или null, если раздел выключен или у курса их нет. */
export function getMaterials(id: string): CourseMaterials | null {
  if (!STUDY_ENABLED) return null;
  return MATERIALS[id as CourseKey] ?? null;
}

export * from "./types";
