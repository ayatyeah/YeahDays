"use client";

import { useCallback, useState } from "react";
import { getProviders, signIn } from "next-auth/react";
import { enterApp } from "@/lib/fastSignIn";
import { useYgStore } from "@/store/useYgStore";
import { useEntry } from "./EntryStage";

/**
 * После входа. Без выбранного электива — онбординг: полная загрузка (см.
 * fastSignIn), но камера продолжит полёт с того же места. Иначе — прыжок
 * в приложение.
 */
export function useAfterSignIn() {
  const e = useEntry();
  const elective = useYgStore((s) => s.elective);
  const { handoff, warp, callbackUrl } = e;
  return useCallback(async () => {
    // На новом устройстве электив есть в аккаунте, но ещё не в браузере — не гоняем человека по онбордингу второй раз.
    const known = elective ?? await fetch("/api/elective", { cache: "no-store", signal: AbortSignal.timeout(4000) })
      .then((r) => (r.ok ? r.json() : null)).then((d: { elective?: string | null } | null) => d?.elective ?? null).catch(() => null);
    if (!known) { handoff(); enterApp("/onboarding?callbackUrl=" + encodeURIComponent(callbackUrl)); return; }
    warp(() => enterApp(callbackUrl));
  }, [elective, handoff, warp, callbackUrl]);
}

/** Вход через Microsoft AITU: камера летит вперёд, пока открывается страница Microsoft. */
export function useMicrosoft({ onMsPage = false }: { onMsPage?: boolean } = {}) {
  const e = useEntry();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { go, flyTo } = e;
  const start = useCallback(async (callbackUrl: string) => {
    setBusy(true); setError(null);
    try {
      const providers = await getProviders();
      // Вход Microsoft на сервере не настроен — окно Microsoft объяснит, что делать.
      if (!providers?.["microsoft-entra-id"]) {
        setBusy(false);
        if (onMsPage) setError("Microsoft sign-in isn't set up yet. Use email for now.");
        else go("ms");
        return;
      }
      flyTo("ms");
      // Старый service worker с preload ломал одноразовый код возврата от Microsoft.
      const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
      await reg?.navigationPreload?.disable();
      const res = await signIn("microsoft-entra-id", { redirect: false, callbackUrl });
      if (!res?.url || res.error) throw new Error();
      window.location.assign(res.url);
    } catch {
      setError("Couldn't open Microsoft. Try again.");
      setBusy(false);
    }
  }, [go, flyTo, onMsPage]);
  return { busy, error, start };
}
