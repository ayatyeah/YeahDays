"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ElectiveKey } from "@/lib/yg/data";

export interface YgPrefs {
  gaps: boolean;
  hol: boolean;
  dimLms: boolean;
  push: boolean;
  before: "off" | "5" | "10" | "15";
  teams: boolean;
  dl: { d3: boolean; d1: boolean; h3: boolean; h1: boolean };
  quiet: boolean;
  order: "sched" | "abc";
  shuffle: boolean;
  instant: boolean;
  motion: "full" | "less";
}

export const DEFAULT_PREFS: YgPrefs = {
  gaps: true, hol: true, dimLms: true, push: true, before: "10", teams: true,
  dl: { d3: false, d1: true, h3: true, h1: false }, quiet: true,
  order: "sched", shuffle: true, instant: false, motion: "full",
};

interface YgState {
  elective: ElectiveKey | null;
  /** id аккаунта, которому принадлежит elective; null — выбран до входа (гость или старая версия). */
  electiveOwner: string | null;
  electiveDirty: boolean;
  accent: string;
  defMode: "day" | "week";
  lang: "RU" | "EN" | "KK";
  collapsed: boolean;
  prefs: YgPrefs;
  setElective: (e: ElectiveKey) => void;
  adoptElective: (owner: string, e: ElectiveKey | null, dirty?: boolean) => void;
  setAccent: (c: string) => void;
  setDefMode: (m: "day" | "week") => void;
  setLang: (l: "RU" | "EN" | "KK") => void;
  setCollapsed: (v: boolean) => void;
  setPref: <K extends keyof YgPrefs>(k: K, v: YgPrefs[K]) => void;
}

/** Сохранить электив в аккаунт. Не вышло (нет сети) — выбор остаётся в браузере. */
export function saveElective(elective: ElectiveKey, owner = useYgStore.getState().electiveOwner): Promise<unknown> {
  return fetch("/api/elective", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ elective, owner }), signal: AbortSignal.timeout(8000) }).then(r => { if (!r.ok) throw new Error("elective save failed");
    const s = useYgStore.getState(); if (s.electiveOwner === owner && s.elective === elective) useYgStore.setState({ electiveDirty: false }); });
}

/** Настройки нового интерфейса. Живут в браузере (ключ yg-prefs). */
export const useYgStore = create<YgState>()(
  persist(
    (set, get) => ({
      elective: null,
      electiveOwner: null,
      electiveDirty: false,
      accent: "#7088FF",
      defMode: "day",
      lang: "RU",
      collapsed: false,
      prefs: DEFAULT_PREFS,
      setElective: (elective) => {
        set({ elective, electiveDirty: true });
        if (get().electiveOwner) void saveElective(elective).catch(() => {});
      },
      adoptElective: (electiveOwner, elective, electiveDirty = false) => set({ electiveOwner, elective, electiveDirty }),
      setAccent: (accent) => set({ accent }),
      setDefMode: (defMode) => set({ defMode }),
      setLang: (lang) => set({ lang }),
      setCollapsed: (collapsed) => set({ collapsed }),
      setPref: (k, v) => set((s) => ({ prefs: { ...s.prefs, [k]: v } })),
    }),
    {
      name: "yg-prefs",
      version: 1,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<YgState>;
        return { ...current, ...p, prefs: { ...DEFAULT_PREFS, ...(p.prefs ?? {}), dl: { ...DEFAULT_PREFS.dl, ...(p.prefs?.dl ?? {}) } } };
      },
    },
  ),
);

/** true, когда настройки уже прочитаны из localStorage (до этого — значения по умолчанию). */
export function useYgHydrated(): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (useYgStore.persist.hasHydrated()) setOk(true);
    return useYgStore.persist.onFinishHydration(() => setOk(true));
  }, []);
  return ok;
}
