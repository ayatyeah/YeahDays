/**
 * Реестр материалов курсов.
 *
 * Курс из MATERIALS показывает конспекты и тесты; у остальных страница
 * курса — заглушка «Здесь пока ничего нет», а вложенные адреса отвечают 404.
 *
 * Чтобы добавить курс: положить файл в ./courses/ по образцу
 * sample-sqat.ts и добавить его в MATERIALS. Подробно — REDESIGN.md,
 * «Конспекты и тесты».
 */

import type { CourseKey } from "../data";
import type { CourseMaterials } from "./types";
import { SQAT } from "./courses/sqat";

export const MATERIALS: Partial<Record<CourseKey, CourseMaterials>> = { sqat: SQAT };

/** Материалы курса или null, если у курса их нет. */
export function getMaterials(id: string): CourseMaterials | null {
  return MATERIALS[id as CourseKey] ?? null;
}

export * from "./types";
