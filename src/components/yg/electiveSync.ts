"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ELECTIVE_KEYS, type ElectiveKey } from "@/lib/yg/data";
import { saveElective, useYgHydrated, useYgStore } from "@/store/useYgStore";

const loads = new Map<string, { promise: Promise<ElectiveKey | null>; at: number }>();
let activeOwner: string | null = null;
let generation = 0;
function load(uid: string) {
  const cached = loads.get(uid);
  if (cached && Date.now() - cached.at < 60_000) return cached.promise;
  const promise = fetch("/api/elective", { cache: "no-store", signal: AbortSignal.timeout(6000) })
    .then(async r => { if (!r.ok) throw new Error("elective"); return r.json(); })
    .then(({ elective }: { elective: ElectiveKey | null }) => ELECTIVE_KEYS.includes(elective as ElectiveKey) ? elective : null)
    .catch(error => { loads.delete(uid); throw error; });
  if (loads.size >= 32) loads.delete(loads.keys().next().value!);
  loads.set(uid, { promise, at: Date.now() });
  return promise;
}
/** Same-account offline data renders immediately; late replies cannot cross accounts. */
export function useElectiveSync() {
  const { data, status } = useSession();
  const uid = data?.user?.id ?? null;
  const hydrated = useYgHydrated();
  const owner = useYgStore(s => s.electiveOwner);
  const elective = useYgStore(s => s.elective);
  const [result, setResult] = useState<{ uid: string; missing: boolean } | null>(null);
  useEffect(() => {
    if (!hydrated || status === "loading") return;
    if (activeOwner !== uid) { activeOwner = uid; generation++; }
    if (!uid) return;
    const g = generation;
    let off = false;
    const sync = async () => {
      const before = useYgStore.getState();
      let missing = false;
      try {
        if (before.elective && before.electiveDirty && (!before.electiveOwner || before.electiveOwner === uid)) {
          before.adoptElective(uid, before.elective, true);
          await saveElective(before.elective, uid); loads.delete(uid); return;
        }
        const remote = await load(uid);
        if (off || activeOwner !== uid || generation !== g) return;
        const s = useYgStore.getState();
        // Do not overwrite a selection the user made while the read was in flight.
        if (s.electiveDirty && s.electiveOwner === uid) return;
        if (s.elective !== before.elective && s.electiveOwner === uid) return;
        if (remote) s.adoptElective(uid, remote);
        else if (s.elective && (s.electiveOwner === uid || s.electiveOwner === null)) {
          s.adoptElective(uid, s.elective, true); await saveElective(s.elective, uid);
        } else {
          s.adoptElective(uid, null);
          missing = true;
        }
      } catch {
        if (off || activeOwner !== uid || generation !== g) return;
        const s = useYgStore.getState();
        if (s.electiveOwner !== uid) s.adoptElective(uid, s.electiveOwner === null ? s.elective : null);
      } finally {
        if (!off && activeOwner === uid && generation === g) setResult({ uid, missing });
      }
    };
    void sync();
    const visible = () => { if (document.visibilityState === "visible") void sync(); };
    window.addEventListener("online", visible); document.addEventListener("visibilitychange", visible);
    return () => { off = true; window.removeEventListener("online", visible); document.removeEventListener("visibilitychange", visible); };
  }, [hydrated, uid, status]);
  const hasSelection = !!uid && owner === uid && !!elective;
  const finished = !!uid && result?.uid === uid;
  return {
    ready: hydrated && status !== "loading" && (!uid || finished || hasSelection),
    needsSelection: hydrated && status === "authenticated" && finished && result.missing && !hasSelection,
  };
}

/** While a new session is resolving, render the shared schedule without a cached elective. */
export function useAccountElective() {
  const { data } = useSession();
  const uid = data?.user?.id;
  return useYgStore(s => uid && s.electiveOwner === uid ? s.elective : null);
}
