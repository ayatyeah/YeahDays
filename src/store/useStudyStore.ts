"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { emptyStudyProgress, mergeStudyProgress, normalizeStudyProgress, type StudyProgress } from "@/lib/studyProgress";
interface StudyState extends StudyProgress {
  owner: string | null;
  byOwner: Record<string, StudyProgress>;
  forget: (owner: string) => void;
  activate: (owner: string | null) => void;
  mergeRemote: (owner: string, data: unknown) => void;
  markRead: (key: string, part: number) => void;
  saveScore: (key: string, pct: number) => void;
  saveMock: (course: string, pct: number) => void;
}
/** Legacy `yg-study` is deliberately not assigned to whoever logs in next. */
export const useStudyStore = create<StudyState>()(persist((set) => {
  const update = (patch: Partial<StudyProgress>) => set((s) => {
    if (!s.owner) return s;
    const data = mergeStudyProgress(s, patch);
    return { ...data, byOwner: { ...s.byOwner, [s.owner]: data } };
  });
  return {
    ...emptyStudyProgress(), owner: null, byOwner: {},
    forget: (owner) => set((s) => {
      const byOwner = { ...s.byOwner }; delete byOwner[owner];
      return { byOwner, ...(s.owner === owner ? { owner: null, ...emptyStudyProgress() } : {}) };
    }),
    activate: (owner) => set((s) => ({ owner, ...normalizeStudyProgress(owner ? s.byOwner[owner] : null) })),
    mergeRemote: (owner, remote) => set((s) => {
      if (s.owner !== owner) return s;
      const data = mergeStudyProgress(s, remote);
      if (JSON.stringify(data) === JSON.stringify(normalizeStudyProgress(s))) return s;
      return { ...data, byOwner: { ...s.byOwner, [owner]: data } };
    }),
    markRead: (key, part) => update({ read: { [key]: [part] } }),
    saveScore: (key, pct) => update({ best: { [key]: pct } }),
    saveMock: (course, pct) => update({ mockBest: { [course]: pct } }),
  };
}, {
  name: "yg-study-v2", version: 1,
  partialize: (s) => ({ byOwner: s.byOwner }),
  merge: (raw, current) => {
    const byOwner: Record<string, StudyProgress> = {};
    for (const [id, data] of Object.entries((raw as { byOwner?: Record<string, unknown> } | null)?.byOwner ?? {})) {
      if (id.length <= 128 && !["__proto__", "constructor", "prototype"].includes(id)) byOwner[id] = normalizeStudyProgress(data);
    }
    return { ...current, byOwner };
  },
}));
