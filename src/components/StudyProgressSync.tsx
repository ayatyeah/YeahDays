"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useStudyStore } from "@/store/useStudyStore";
import { normalizeStudyProgress } from "@/lib/studyProgress";

export default function StudyProgressSync() {
  const { data, status } = useSession();
  const owner = data?.user?.id ?? null;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(useStudyStore.persist.hasHydrated());
    return useStudyStore.persist.onFinishHydration(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!ready || status === "loading") return;
    useStudyStore.getState().activate(owner);
    if (!owner) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined, running = false, again = false, applyingRemote = false;
    const sync = async () => {
      if (controller.signal.aborted || !navigator.onLine) return;
      if (running) { again = true; return; }
      running = true;
      try {
        do {
          again = false;
          const sent = normalizeStudyProgress(useStudyStore.getState());
          const res = await fetch("/api/study/progress", { method: "PUT", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: sent }), signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]) });
          if (!res.ok) throw new Error("sync");
          const remote = await res.json();
          if (controller.signal.aborted) return;
          applyingRemote = true;
          try { useStudyStore.getState().mergeRemote(owner, remote.data); } finally { applyingRemote = false; }
          // Local edits made during the request must reach the next exchange.
          again = JSON.stringify(normalizeStudyProgress(useStudyStore.getState())) !== JSON.stringify(normalizeStudyProgress(remote.data));
        } while (again && !controller.signal.aborted);
      } catch { /* durable per-account data retries on edits, focus or reconnect */ }
      finally { running = false; }
    };
    const unsubscribe = useStudyStore.subscribe((s, old) => {
      if (applyingRemote || s.owner !== owner || s.byOwner[owner] === old.byOwner[owner]) return;
      clearTimeout(timer); timer = setTimeout(() => void sync(), 1200);
    });
    const visible = () => { if (document.visibilityState === "visible") void sync(); };
    void sync();
    window.addEventListener("online", visible); document.addEventListener("visibilitychange", visible);
    const poll = setInterval(visible, 60_000);
    return () => { controller.abort(); unsubscribe(); clearTimeout(timer); clearInterval(poll); window.removeEventListener("online", visible); document.removeEventListener("visibilitychange", visible); useStudyStore.getState().activate(null); };
  }, [owner, status, ready]);
  return null;
}
