"use client";

/**
 * Прогресс по конспектам и тестам — только на устройстве (как и прочие
 * настройки нового интерфейса). Ключ лекции: "<курс>:<номер лекции>".
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface StudyState {
  /** прочитанные части лекций */
  read: Record<string, number[]>;
  /** лучший результат квиза лекции, % */
  best: Record<string, number>;
  /** лучший результат пробного экзамена курса, % */
  mockBest: Record<string, number>;
  markRead: (key: string, part: number) => void;
  saveScore: (key: string, pct: number) => void;
  saveMock: (course: string, pct: number) => void;
}

export const useStudyStore = create<StudyState>()(
  persist(
    (set) => ({
      read: {},
      best: {},
      mockBest: {},
      markRead: (key, part) => set((s) => (s.read[key]?.includes(part) ? s : { read: { ...s.read, [key]: [...(s.read[key] ?? []), part] } })),
      saveScore: (key, pct) => set((s) => ({ best: { ...s.best, [key]: Math.max(pct, s.best[key] ?? 0) } })),
      saveMock: (course, pct) => set((s) => ({ mockBest: { ...s.mockBest, [course]: Math.max(pct, s.mockBest[course] ?? 0) } })),
    }),
    { name: "yg-study", version: 1 },
  ),
);
